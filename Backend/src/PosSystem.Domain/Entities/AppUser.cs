using PosSystem.Domain.Common;
using PosSystem.Domain.Constants;
using PosSystem.Domain.Exceptions;

namespace PosSystem.Domain.Entities;

/// <summary>
/// User identity entity supporting Admin and Cashier roles for authentication and authorization.
/// </summary>
public class AppUser : AuditableEntity<int>, IAggregateRoot
{
    public string Username { get; private set; } = string.Empty;
    public string PasswordHash { get; private set; } = string.Empty;
    public string Role { get; private set; } = Roles.Cashier;
    public bool IsActive { get; private set; } = true;
    public string? PinHash { get; private set; }
    public string? PinLookupHash { get; private set; }
    public int FailedPinAttempts { get; private set; } = 0;
    public DateTime? PinLockoutEndUtc { get; private set; }

    // EF Core parameterless constructor
    protected AppUser() { }

    public AppUser(string username, string passwordHash, string role)
    {
        SetUsername(username);
        SetPasswordHash(passwordHash);
        SetRole(role);
        IsActive = true;
    }

    public void ChangeUsername(string newUsername)
    {
        SetUsername(newUsername);
    }

    public void ChangePassword(string newPasswordHash)
    {
        SetPasswordHash(newPasswordHash);
    }

    public void SetRole(string role)
    {
        if (string.IsNullOrWhiteSpace(role))
        {
            throw new BusinessRuleValidationException("USER_ROLE_REQUIRED", "User role is required.");
        }

        if (!Roles.All.Contains(role))
        {
            throw new BusinessRuleValidationException("INVALID_USER_ROLE", $"Role '{role}' is not supported. Supported roles: Admin, Cashier.");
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

    public void SetPin(string pinHash, string? pinLookupHash = null)
    {
        if (string.IsNullOrWhiteSpace(pinHash))
        {
            throw new BusinessRuleValidationException("PIN_HASH_REQUIRED", "PIN hash cannot be empty.");
        }

        PinHash = pinHash;
        PinLookupHash = pinLookupHash;
        FailedPinAttempts = 0;
        PinLockoutEndUtc = null;
    }

    public void RemovePin()
    {
        PinHash = null;
        PinLookupHash = null;
        FailedPinAttempts = 0;
        PinLockoutEndUtc = null;
    }

    public void RecordFailedPinAttempt(int maxAttempts, TimeSpan lockoutDuration, DateTime now)
    {
        FailedPinAttempts++;
        if (FailedPinAttempts >= maxAttempts)
        {
            PinLockoutEndUtc = now.Add(lockoutDuration);
        }
    }

    public void ResetPinLockout()
    {
        FailedPinAttempts = 0;
        PinLockoutEndUtc = null;
    }

    public bool IsPinLockedOut(DateTime now)
    {
        return PinLockoutEndUtc.HasValue && PinLockoutEndUtc.Value > now;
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
