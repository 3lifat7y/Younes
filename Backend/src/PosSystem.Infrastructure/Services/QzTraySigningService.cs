using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;
using System.Text;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using PosSystem.Application.Common.Interfaces;

namespace PosSystem.Infrastructure.Services;

/// <summary>
/// Production-grade cryptographic signing service for QZ Tray silent printing.
/// Maintains private signing keys safely on the server and issues SHA-512 digital signatures.
/// </summary>
public class QzTraySigningService : IQzTraySigningService, IDisposable
{
    private readonly RSA _rsa;
    private readonly string _certificatePem;
    private readonly ILogger<QzTraySigningService> _logger;
    private bool _disposed;

    public QzTraySigningService(IConfiguration configuration, ILogger<QzTraySigningService> logger)
    {
        _logger = logger;

        const string defaultPersistentPath = @"C:\ProgramData\YounesPos\certs\qz-signing.pfx";

        var certPassword = Environment.GetEnvironmentVariable("PRINTING__CERTIFICATEPASSWORD")
            ?? configuration["Printing:CertificatePassword"]
            ?? "YounesPosQzSecret2026!";

        // 1. First priority: Load from Base64 configuration / environment variable (cloud-safe, container-safe)
        var certBase64 = Environment.GetEnvironmentVariable("PRINTING__CERTIFICATEBASE64PFX")
            ?? configuration["Printing:CertificateBase64Pfx"];

        if (!string.IsNullOrWhiteSpace(certBase64))
        {
            try
            {
                var rawBytes = Convert.FromBase64String(certBase64.Trim());
                var cert = X509CertificateLoader.LoadPkcs12(rawBytes, certPassword, X509KeyStorageFlags.Exportable | X509KeyStorageFlags.PersistKeySet);
                _rsa = cert.GetRSAPrivateKey() ?? throw new InvalidOperationException("Configured Base64 certificate does not contain an RSA private key.");
                _certificatePem = cert.ExportCertificatePem();
                _logger.LogInformation("Successfully loaded QZ Tray certificate from Base64 configuration. Subject='{Subject}', Thumbprint='{Thumbprint}', ValidUntil='{ValidUntil}'",
                    cert.Subject, cert.Thumbprint, cert.NotAfter);
                return;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to load QZ Tray certificate from Base64 configuration. Falling back to disk paths.");
            }
        }

        // 2. Second priority: Load from physical file path on disk
        var configuredPath = configuration["Printing:CertificatePath"];
        var candidatePaths = new List<string>();

        if (!string.IsNullOrWhiteSpace(configuredPath))
        {
            candidatePaths.Add(Path.IsPathRooted(configuredPath) ? configuredPath : Path.Combine(AppContext.BaseDirectory, configuredPath));
        }

        candidatePaths.Add(Path.Combine(AppContext.BaseDirectory, "certs", "qz-signing.pfx"));
        candidatePaths.Add(Path.Combine(Directory.GetCurrentDirectory(), "certs", "qz-signing.pfx"));
        candidatePaths.Add(defaultPersistentPath);

        foreach (var resolvedPath in candidatePaths.Distinct())
        {
            if (File.Exists(resolvedPath))
            {
                try
                {
                    _logger.LogInformation("Loading persistent QZ Tray certificate from {CertPath}", resolvedPath);
                    var cert = X509CertificateLoader.LoadPkcs12FromFile(resolvedPath, certPassword, X509KeyStorageFlags.Exportable | X509KeyStorageFlags.PersistKeySet);
                    _rsa = cert.GetRSAPrivateKey() ?? throw new InvalidOperationException("Configured certificate does not contain an RSA private key.");
                    _certificatePem = cert.ExportCertificatePem();
                    _logger.LogInformation("Successfully loaded QZ Tray certificate from {CertPath}. Subject='{Subject}', Thumbprint='{Thumbprint}', ValidUntil='{ValidUntil}'",
                        resolvedPath, cert.Subject, cert.Thumbprint, cert.NotAfter);
                    return;
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Failed to load persistent QZ Tray certificate from {CertPath}.", resolvedPath);
                }
            }
        }

        var isProduction = string.Equals(Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT"), "Production", StringComparison.OrdinalIgnoreCase)
            || string.Equals(configuration["Environment"], "Production", StringComparison.OrdinalIgnoreCase);

        if (isProduction)
        {
            throw new InvalidOperationException(
                "CRITICAL: QZ Tray signing certificate could not be loaded from configuration or disk in Production. " +
                "Dynamic regeneration is disabled to protect client QZ Tray certificate trust. " +
                "Ensure 'Printing:CertificateBase64Pfx' or 'certs/qz-signing.pfx' is deployed.");
        }

        // 3. Fallback for Local Development & Testing: Generate self-signed RSA-2048 keypair
        _logger.LogWarning("No existing QZ Tray certificate found. Generating development RSA-2048 signing key pair.");
        _rsa = RSA.Create(2048);
        var subject = new X500DistinguishedName("CN=Younes POS Digital Signing, O=Younes Perfumes & Cosmetics, C=EG");
        var certRequest = new CertificateRequest(subject, _rsa, HashAlgorithmName.SHA512, RSASignaturePadding.Pkcs1);
        certRequest.CertificateExtensions.Add(new X509BasicConstraintsExtension(false, false, 0, false));
        certRequest.CertificateExtensions.Add(new X509KeyUsageExtension(X509KeyUsageFlags.DigitalSignature, true));

        var selfSigned = certRequest.CreateSelfSigned(
            DateTimeOffset.UtcNow.AddDays(-1),
            DateTimeOffset.UtcNow.AddYears(10));

        _certificatePem = selfSigned.ExportCertificatePem();

        // Persist to disk so certificate fingerprint remains stable across backend restarts
        var savePath = candidatePaths.FirstOrDefault() ?? Path.Combine(AppContext.BaseDirectory, "certs", "qz-signing.pfx");
        try
        {
            var targetDir = Path.GetDirectoryName(savePath);
            if (!string.IsNullOrEmpty(targetDir) && !Directory.Exists(targetDir))
            {
                Directory.CreateDirectory(targetDir);
            }

            var pfxBytes = selfSigned.Export(X509ContentType.Pfx, certPassword);
            File.WriteAllBytes(savePath, pfxBytes);
            _logger.LogInformation("Persisted QZ Tray signing certificate to {CertPath}", savePath);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Could not persist QZ Tray certificate to disk. Using in-memory certificate.");
        }
    }

    /// <inheritdoc />
    public string GetPublicCertificatePem()
    {
        ObjectDisposedException.ThrowIf(_disposed, this);
        return _certificatePem;
    }

    /// <inheritdoc />
    public string SignData(string toSign)
    {
        ObjectDisposedException.ThrowIf(_disposed, this);

        if (string.IsNullOrEmpty(toSign))
        {
            throw new ArgumentException("Payload to sign cannot be null or empty.", nameof(toSign));
        }

        byte[] dataBytes = Encoding.UTF8.GetBytes(toSign);
        byte[] signatureBytes = _rsa.SignData(dataBytes, HashAlgorithmName.SHA512, RSASignaturePadding.Pkcs1);

        return Convert.ToBase64String(signatureBytes);
    }

    public void Dispose()
    {
        if (!_disposed)
        {
            _rsa.Dispose();
            _disposed = true;
            GC.SuppressFinalize(this);
        }
    }
}
