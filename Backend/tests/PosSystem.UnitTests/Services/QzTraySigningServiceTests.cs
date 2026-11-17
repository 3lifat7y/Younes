using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;
using System.Text;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using PosSystem.Infrastructure.Services;
using Xunit;

namespace PosSystem.UnitTests.Services;

public class QzTraySigningServiceTests
{
    private readonly IConfiguration _emptyConfig;

    public QzTraySigningServiceTests()
    {
        _emptyConfig = new ConfigurationBuilder().Build();
    }

    [Fact]
    public void GetPublicCertificatePem_ShouldReturnValidX509PemHeaderAndFooter()
    {
        using var service = new QzTraySigningService(_emptyConfig, NullLogger<QzTraySigningService>.Instance);

        var pem = service.GetPublicCertificatePem();

        Assert.NotNull(pem);
        Assert.StartsWith("-----BEGIN CERTIFICATE-----", pem.Trim());
        Assert.EndsWith("-----END CERTIFICATE-----", pem.Trim());

        // Verify it can be parsed as a real X509 Certificate
        using var cert = X509Certificate2.CreateFromPem(pem);
        Assert.NotNull(cert);
        Assert.Contains("Younes POS", cert.Subject);
    }

    [Fact]
    public void SignData_ShouldReturnCryptographicallyValidSignature_VerifiableWithPublicKey()
    {
        using var service = new QzTraySigningService(_emptyConfig, NullLogger<QzTraySigningService>.Instance);
        var toSign = "test_qz_tray_payload_timestamp_" + DateTimeOffset.UtcNow.ToUnixTimeSeconds();

        var signatureBase64 = service.SignData(toSign);

        Assert.NotNull(signatureBase64);
        var signatureBytes = Convert.FromBase64String(signatureBase64);
        Assert.NotEmpty(signatureBytes);

        // Verify mathematically using public key from certificate
        var pem = service.GetPublicCertificatePem();
        using var cert = X509Certificate2.CreateFromPem(pem);
        using var rsaPublic = cert.GetRSAPublicKey();
        Assert.NotNull(rsaPublic);

        var dataBytes = Encoding.UTF8.GetBytes(toSign);
        var isValid = rsaPublic.VerifyData(dataBytes, signatureBytes, HashAlgorithmName.SHA512, RSASignaturePadding.Pkcs1);

        Assert.True(isValid, "The generated RSA-SHA512 signature must verify successfully against the public certificate.");
    }

    [Fact]
    public void SignData_WithTamperedData_ShouldFailVerification()
    {
        using var service = new QzTraySigningService(_emptyConfig, NullLogger<QzTraySigningService>.Instance);
        var toSign = "original_request_data";

        var signatureBase64 = service.SignData(toSign);
        var signatureBytes = Convert.FromBase64String(signatureBase64);

        var pem = service.GetPublicCertificatePem();
        using var cert = X509Certificate2.CreateFromPem(pem);
        using var rsaPublic = cert.GetRSAPublicKey()!;

        // Attempt verification with modified/tampered data
        var tamperedBytes = Encoding.UTF8.GetBytes("tampered_request_data");
        var isValid = rsaPublic.VerifyData(tamperedBytes, signatureBytes, HashAlgorithmName.SHA512, RSASignaturePadding.Pkcs1);

        Assert.False(isValid, "Tampered data must fail signature verification.");
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    public void SignData_WithNullOrEmptyPayload_ShouldThrowArgumentException(string? invalidToSign)
    {
        using var service = new QzTraySigningService(_emptyConfig, NullLogger<QzTraySigningService>.Instance);

        Assert.Throws<ArgumentException>(() => service.SignData(invalidToSign!));
    }
}
