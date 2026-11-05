using PosSystem.Domain.Entities;

namespace PosSystem.Application.Common.Interfaces;

/// <summary>
/// Service abstraction for issuing signed JWT tokens.
/// </summary>
public interface IJwtTokenService
{
    (string Token, DateTime ExpiresAtUtc) GenerateToken(AppUser user);
    (string Token, DateTime ExpiresAtUtc) GenerateSystemToken();
}
