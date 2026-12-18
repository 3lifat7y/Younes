using PosSystem.Domain.Common;
using PosSystem.Domain.Exceptions;

namespace PosSystem.Domain.Entities;

/// <summary>
/// Individual line item recorded in a supplier purchase invoice with frozen actual purchase cost.
/// </summary>
public class PurchaseInvoiceItem : BaseEntity<int>
{
    public int PurchaseInvoiceId { get; private set; }
    public int ProductId { get; private set; }
    public string ProductNameSnapshot { get; private set; } = string.Empty;
    public int Quantity { get; private set; }
    public decimal ActualPurchasePricePerUnit { get; private set; }
    public decimal LineTotal { get; private set; }
    public int? CartonQuantity { get; private set; }
    public int? LoosePieceQuantity { get; private set; }
    public int? UnitsPerCartonSnapshot { get; private set; }
    public decimal? CartonPurchasePriceSnapshot { get; private set; }

    // Navigation properties
    public virtual PurchaseInvoice? PurchaseInvoice { get; private set; }
    public virtual Product? Product { get; private set; }

    // EF Core parameterless constructor
    protected PurchaseInvoiceItem() { }

    public PurchaseInvoiceItem(
        int productId,
        string productNameSnapshot,
        int quantity,
        decimal actualPurchasePricePerUnit,
        int? cartonQuantity = null,
        int? loosePieceQuantity = null,
        int? unitsPerCartonSnapshot = null,
        decimal? cartonPurchasePriceSnapshot = null,
        decimal? lineTotalOverride = null)
    {
        if (productId <= 0)
        {
            throw new BusinessRuleValidationException("INVALID_PRODUCT_ID", "Valid product ID is required.");
        }

        if (string.IsNullOrWhiteSpace(productNameSnapshot))
        {
            throw new BusinessRuleValidationException("PRODUCT_NAME_SNAPSHOT_REQUIRED", "Product name snapshot is required.");
        }

        if (quantity <= 0)
        {
            throw new BusinessRuleValidationException("INVALID_QUANTITY", "Purchase item quantity must be greater than zero.");
        }

        if (actualPurchasePricePerUnit < 0)
        {
            throw new BusinessRuleValidationException("INVALID_PURCHASE_PRICE", "Actual purchase price per unit cannot be negative.");
        }

        if (lineTotalOverride.HasValue && lineTotalOverride.Value < 0)
        {
            throw new BusinessRuleValidationException("INVALID_LINE_TOTAL", "Line total cannot be negative.");
        }

        ValidateCartonMetadata(quantity, cartonQuantity, loosePieceQuantity, unitsPerCartonSnapshot, cartonPurchasePriceSnapshot);

        ProductId = productId;
        ProductNameSnapshot = productNameSnapshot.Trim();
        Quantity = quantity;
        ActualPurchasePricePerUnit = actualPurchasePricePerUnit;
        LineTotal = lineTotalOverride ?? (quantity * actualPurchasePricePerUnit);
        CartonQuantity = cartonQuantity;
        LoosePieceQuantity = loosePieceQuantity;
        UnitsPerCartonSnapshot = unitsPerCartonSnapshot;
        CartonPurchasePriceSnapshot = cartonPurchasePriceSnapshot;
    }

    public static (decimal EffectiveUnitPrice, decimal? CartonPriceSnapshot, decimal LineTotal) ResolvePricingFromProduct(
        Product product,
        int totalQuantity,
        int? cartonQuantity,
        int? loosePieceQuantity,
        int? unitsPerCartonSnapshot)
    {
        var hasCartonBreakdown = cartonQuantity.HasValue
            && cartonQuantity.Value > 0
            && unitsPerCartonSnapshot.HasValue
            && unitsPerCartonSnapshot.Value >= 2;

        if (hasCartonBreakdown && product.CartonPurchasePrice.HasValue)
        {
            var loose = loosePieceQuantity ?? 0;
            var lineTotal = Math.Round(
                (cartonQuantity!.Value * product.CartonPurchasePrice.Value) + (loose * product.DefaultPurchasePrice),
                2,
                MidpointRounding.AwayFromZero);
            var effectiveUnitPrice = totalQuantity > 0
                ? Math.Round(lineTotal / totalQuantity, 4, MidpointRounding.AwayFromZero)
                : product.DefaultPurchasePrice;
            return (effectiveUnitPrice, product.CartonPurchasePrice.Value, lineTotal);
        }

        decimal? cartonPriceSnapshot = product.CartonPurchasePrice;
        if (!cartonPriceSnapshot.HasValue)
        {
            var units = (unitsPerCartonSnapshot.HasValue && unitsPerCartonSnapshot.Value >= 2)
                ? unitsPerCartonSnapshot.Value
                : product.UnitsPerCarton;
            if (units.HasValue && units.Value >= 2)
            {
                cartonPriceSnapshot = Math.Round(product.DefaultPurchasePrice * units.Value, 2, MidpointRounding.AwayFromZero);
            }
        }

        var pieceLineTotal = Math.Round(totalQuantity * product.DefaultPurchasePrice, 2, MidpointRounding.AwayFromZero);
        return (product.DefaultPurchasePrice, cartonPriceSnapshot, pieceLineTotal);
    }

    public void UpdateLine(
        int quantity,
        decimal actualPurchasePricePerUnit,
        int? cartonQuantity = null,
        int? loosePieceQuantity = null,
        int? unitsPerCartonSnapshot = null,
        decimal? cartonPurchasePriceSnapshot = null)
    {
        if (quantity <= 0)
        {
            throw new BusinessRuleValidationException("INVALID_QUANTITY", "Purchase item quantity must be greater than zero.");
        }

        if (actualPurchasePricePerUnit < 0)
        {
            throw new BusinessRuleValidationException("INVALID_PURCHASE_PRICE", "Actual purchase price per unit cannot be negative.");
        }

        ValidateCartonMetadata(quantity, cartonQuantity, loosePieceQuantity, unitsPerCartonSnapshot, cartonPurchasePriceSnapshot);

        Quantity = quantity;
        ActualPurchasePricePerUnit = actualPurchasePricePerUnit;
        LineTotal = quantity * actualPurchasePricePerUnit;
        CartonQuantity = cartonQuantity;
        LoosePieceQuantity = loosePieceQuantity;
        UnitsPerCartonSnapshot = unitsPerCartonSnapshot;
        CartonPurchasePriceSnapshot = cartonPurchasePriceSnapshot;
    }

    private static void ValidateCartonMetadata(
        int totalPieces,
        int? cartonQuantity,
        int? loosePieceQuantity,
        int? unitsPerCartonSnapshot,
        decimal? cartonPurchasePriceSnapshot)
    {
        if (cartonQuantity.HasValue && cartonQuantity.Value < 0)
        {
            throw new BusinessRuleValidationException("INVALID_CARTON_QUANTITY", "Carton quantity cannot be negative.");
        }

        if (loosePieceQuantity.HasValue && loosePieceQuantity.Value < 0)
        {
            throw new BusinessRuleValidationException("INVALID_LOOSE_QUANTITY", "Loose piece quantity cannot be negative.");
        }

        if (cartonPurchasePriceSnapshot.HasValue && cartonPurchasePriceSnapshot.Value < 0)
        {
            throw new BusinessRuleValidationException("INVALID_CARTON_PURCHASE_PRICE", "Carton purchase price cannot be negative.");
        }

        if (cartonQuantity.HasValue && cartonQuantity.Value > 0)
        {
            if (!unitsPerCartonSnapshot.HasValue || unitsPerCartonSnapshot.Value < 2)
            {
                throw new BusinessRuleValidationException("INVALID_UNITS_PER_CARTON", "Units per carton must be at least 2 when carton quantity is greater than zero.");
            }

            var expectedTotal = (cartonQuantity.Value * unitsPerCartonSnapshot.Value) + (loosePieceQuantity ?? 0);
            if (expectedTotal != totalPieces)
            {
                throw new BusinessRuleValidationException("CARTON_QUANTITY_MISMATCH", $"Total pieces ({totalPieces}) must equal (cartons * unitsPerCarton) + loose pieces ({expectedTotal}).");
            }
        }
    }
}
