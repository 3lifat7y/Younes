using PosSystem.Domain.Common;
using PosSystem.Domain.Constants;
using PosSystem.Domain.Exceptions;

namespace PosSystem.Domain.Entities;

/// <summary>
/// Internal system audit identity entity.
/// Retained strictly for technical audit trails, foreign-key referential integrity, and historical invoices.
/// Does not represent an interactive login account (all POS logins use the shared System PIN).
/// </summary>
public class AppUser : AuditableEntity<int>, IAggregateRoot
{
    public string Username { get; private set; } = string.Empty;
    public string PasswordHash { get; private set; } = string.Empty;
    public string Role { get; private set; } = Roles.Admin;
    public bool IsActive { get; private set; } = true;

    // EF Core parameterless constructor
    protected AppUser() { }

    public AppUser(string username, string passwordHash, string role = Roles.Admin)
    {
        SetUsername(username);
        SetPasswordHash(passwordHash);
        SetRole(role);
        IsActive = true;
    }

    public void SetRole(string role)
    {
        if (string.IsNullOrWhiteSpace(role))
        {
            throw new BusinessRuleValidationException("USER_ROLE_REQUIRED", "User role is required.");
        }

        if (!Roles.All.Contains(role))
        {
            throw new BusinessRuleValidationException("INVALID_USER_ROLE", $"Role '{role}' is not supported. Supported role: Admin.");
        }

        Role = role;
    }

    public void Deactivate()
    {
        IsActive = false;
    }

    public void Activate()
    {
        IsActive = true;
    }

    private void SetUsername(string username)
    {
        if (string.IsNullOrWhiteSpace(username))
        {
            throw new BusinessRuleValidationException("USERNAME_REQUIRED", "Username cannot be empty.");
        }

        var trimmed = username.Trim();
        if (trimmed.Length < 3 || trimmed.Length > 100)
        {
            throw new BusinessRuleValidationException("INVALID_USERNAME_LENGTH", "Username must be between 3 and 100 characters.");
        }

        Username = trimmed;
    }

    private void SetPasswordHash(string passwordHash)
    {
        if (string.IsNullOrWhiteSpace(passwordHash))
        {
            throw new BusinessRuleValidationException("PASSWORD_HASH_REQUIRED", "Password hash cannot be empty.");
        }

        PasswordHash = passwordHash;
    }
}
