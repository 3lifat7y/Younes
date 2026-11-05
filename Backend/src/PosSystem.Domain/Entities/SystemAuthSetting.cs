using PosSystem.Domain.Common;
using PosSystem.Domain.Exceptions;

namespace PosSystem.Domain.Entities;

/// <summary>
/// Singleton system-level authentication configuration storing the shared POS PIN hash.
/// </summary>
public class SystemAuthSetting : AuditableEntity<int>, IAggregateRoot
{
    public const int SingletonId = 1;

    public string PinHash { get; private set; } = string.Empty;
    public DateTime? PinLastChangedAtUtc { get; private set; }

    // EF Core parameterless constructor
    protected SystemAuthSetting() { }

    public SystemAuthSetting(string pinHash, DateTime? pinLastChangedAtUtc = null)
    {
        Id = SingletonId;
        SetPinHash(pinHash, pinLastChangedAtUtc);
    }

    public void SetPinHash(string pinHash, DateTime? pinLastChangedAtUtc = null)
    {
        if (string.IsNullOrWhiteSpace(pinHash))
        {
            throw new BusinessRuleValidationException("PIN_HASH_REQUIRED", "System PIN hash cannot be empty.");
        }

        PinHash = pinHash;
        PinLastChangedAtUtc = pinLastChangedAtUtc ?? DateTime.UtcNow;
    }
}
