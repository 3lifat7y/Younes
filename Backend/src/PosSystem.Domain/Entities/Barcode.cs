using PosSystem.Domain.Common;
using PosSystem.Domain.Exceptions;

namespace PosSystem.Domain.Entities;

/// <summary>
/// Active 1-to-1 Code 128 barcode associated with a catalog product in Younes Perfumes & Cosmetics.
/// </summary>
public class Barcode : BaseEntity<int>, IAggregateRoot
{
    public const string FormatCode128 = "CODE_128";

    public int ProductId { get; private set; }
    public string BarcodeNumber { get; private set; } = string.Empty;
    public string BarcodeFormat { get; private set; } = FormatCode128;
    public DateTime GeneratedAtUtc { get; private set; } = DateTime.UtcNow;
    public DateTime? LastModifiedAtUtc { get; private set; }

    // Navigation properties
    public virtual Product? Product { get; private set; }
    public virtual BarcodeReservation? Reservation { get; private set; }

    // EF Core parameterless constructor
    protected Barcode() { }

    public Barcode(int productId, string barcodeNumber, string barcodeFormat = FormatCode128)
    {
        if (productId <= 0)
        {
            throw new BusinessRuleValidationException("INVALID_PRODUCT_ID", "Valid product ID is required.");
        }

        if (string.IsNullOrWhiteSpace(barcodeNumber))
        {
            throw new BusinessRuleValidationException("BARCODE_NUMBER_REQUIRED", "Barcode number is required.");
        }

        ProductId = productId;
        BarcodeNumber = barcodeNumber.Trim();
        BarcodeFormat = string.IsNullOrWhiteSpace(barcodeFormat) ? FormatCode128 : barcodeFormat.Trim();
        GeneratedAtUtc = DateTime.UtcNow;
    }

    public void UpdateBarcodeNumber(string newBarcodeNumber, DateTime modifiedAtUtc)
    {
        if (string.IsNullOrWhiteSpace(newBarcodeNumber))
        {
            throw new BusinessRuleValidationException("BARCODE_NUMBER_REQUIRED", "Barcode number is required.");
        }

        BarcodeNumber = newBarcodeNumber.Trim();
        LastModifiedAtUtc = modifiedAtUtc;
    }
}
