using PosSystem.Domain.Common;
using PosSystem.Domain.Exceptions;

namespace PosSystem.Domain.Entities;

/// <summary>
/// Physical stock tracker per catalog product in Younes Perfumes & Cosmetics.
/// Initialized strictly upon first confirmed purchase receiving (Decision 11).
/// </summary>
public class InventoryItem : BaseEntity<int>, IAggregateRoot
{
    public int ProductId { get; private set; }
    public int AvailableQuantity { get; private set; }
    public DateTime LastUpdatedUtc { get; private set; } = DateTime.UtcNow;
    public byte[] RowVersion { get; private set; } = Array.Empty<byte>();

    // Navigation property
    public virtual Product? Product { get; private set; }

    // EF Core parameterless constructor
    protected InventoryItem() { }

    public InventoryItem(int productId, int initialQuantity, DateTime updatedUtc)
    {
        if (productId <= 0)
        {
            throw new BusinessRuleValidationException("INVALID_PRODUCT_ID", "Valid product ID is required.");
        }

        if (initialQuantity < 0)
        {
            throw new BusinessRuleValidationException("NEGATIVE_STOCK_PREVENTED", "Initial inventory quantity cannot be negative.");
        }

        ProductId = productId;
        AvailableQuantity = initialQuantity;
        LastUpdatedUtc = updatedUtc;
    }

    public void Increment(int quantity, DateTime updatedUtc)
    {
        if (quantity < 0)
        {
            throw new BusinessRuleValidationException("INVALID_QUANTITY", "Increment quantity cannot be negative.");
        }

        AvailableQuantity += quantity;
        LastUpdatedUtc = updatedUtc;
    }

    public void Decrement(int quantity, DateTime updatedUtc)
    {
        if (quantity < 0)
        {
            throw new BusinessRuleValidationException("INVALID_QUANTITY", "Decrement quantity cannot be negative.");
        }

        if (AvailableQuantity - quantity < 0)
        {
            throw new BusinessRuleValidationException(
                "NEGATIVE_STOCK_PREVENTED",
                $"Stock cannot be reversed: resulting inventory would be negative. Available: {AvailableQuantity}, Required deduction: {quantity}.");
        }

        AvailableQuantity -= quantity;
        LastUpdatedUtc = updatedUtc;
    }
}
