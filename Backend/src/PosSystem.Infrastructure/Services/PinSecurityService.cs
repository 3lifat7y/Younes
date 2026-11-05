using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Configuration;
using PosSystem.Application.Common.Interfaces;

namespace PosSystem.Infrastructure.Services;

/// <summary>
/// Secure implementation of IPinSecurityService calculating HMAC-SHA256 blind lookup hashes
/// using a protected server-side pepper key.
/// </summary>
public class PinSecurityService : IPinSecurityService
{
    private readonly byte[] _pepperBytes;

    public PinSecurityService(IConfiguration configuration)
    {
        var pepper = configuration["Security:PinPepper"];
        if (string.IsNullOrWhiteSpace(pepper))
        {
            var jwtSecret = configuration["Jwt:SecretKey"] ?? "Default_Dev_Secret_For_Antigravity_PosSystem_2026_Minimum_32_Chars";
            using var sha = SHA256.Create();
            _pepperBytes = sha.ComputeHash(Encoding.UTF8.GetBytes($"PosSystem_CashierPinPepper_Salt_{jwtSecret}"));
        }
        else
        {
            _pepperBytes = Encoding.UTF8.GetBytes(pepper);
        }
    }

    public string ComputePinLookupHash(string pin)
    {
        if (string.IsNullOrWhiteSpace(pin)) return string.Empty;
        using var hmac = new HMACSHA256(_pepperBytes);
        var hashBytes = hmac.ComputeHash(Encoding.UTF8.GetBytes(pin.Trim()));
        return Convert.ToHexString(hashBytes).ToLowerInvariant();
    }
}
