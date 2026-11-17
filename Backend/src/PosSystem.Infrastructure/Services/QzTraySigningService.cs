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

        var configuredPath = configuration["Printing:CertificatePath"];
        var certConfigPath = !string.IsNullOrWhiteSpace(configuredPath)
            ? configuredPath
            : (File.Exists(defaultPersistentPath) ? defaultPersistentPath : "certs/qz-signing.pfx");

        var certPassword = Environment.GetEnvironmentVariable("PRINTING__CERTIFICATEPASSWORD")
            ?? configuration["Printing:CertificatePassword"]
            ?? "YounesPosQzSecret2026!";

        var resolvedPath = Path.IsPathRooted(certConfigPath)
            ? certConfigPath
            : Path.Combine(AppContext.BaseDirectory, certConfigPath);

        if (File.Exists(resolvedPath))
        {
            try
            {
                _logger.LogInformation("Loading persistent QZ Tray certificate from {CertPath}", resolvedPath);
                var cert = X509CertificateLoader.LoadPkcs12FromFile(resolvedPath, certPassword, X509KeyStorageFlags.Exportable | X509KeyStorageFlags.PersistKeySet);
                _rsa = cert.GetRSAPrivateKey() ?? throw new InvalidOperationException("Configured certificate does not contain an RSA private key.");
                _certificatePem = cert.ExportCertificatePem();
                return;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to load persistent QZ Tray certificate from {CertPath}. Will regenerate a persistent certificate.", resolvedPath);
            }
        }

        // Initialize dedicated RSA-2048 keypair with X.509 self-signed certificate
        _logger.LogInformation("Generating stable RSA-2048 signing key pair for QZ Tray silent printing.");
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
        try
        {
            var targetDir = Path.GetDirectoryName(resolvedPath);
            if (!string.IsNullOrEmpty(targetDir) && !Directory.Exists(targetDir))
            {
                Directory.CreateDirectory(targetDir);
            }

            var pfxBytes = selfSigned.Export(X509ContentType.Pfx, certPassword);
            File.WriteAllBytes(resolvedPath, pfxBytes);
            _logger.LogInformation("Persisted QZ Tray signing certificate to {CertPath}", resolvedPath);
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
