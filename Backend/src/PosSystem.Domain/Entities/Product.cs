using PosSystem.Domain.Common;
using PosSystem.Domain.Exceptions;

namespace PosSystem.Domain.Entities;

/// <summary>
/// Master catalog product entity representing merchandise in Younes Perfumes & Cosmetics.
/// Isolated commercial attributes and reference pricing without auto-stock or auto-barcode.
/// </summary>
public class Product : AuditableEntity<int>, IAggregateRoot
{
    public string Name { get; private set; } = string.Empty;
    public int? CategoryId { get; private set; }
    public int? SupplierId { get; private set; }
    public decimal DefaultPurchasePrice { get; private set; }
    public decimal SellingPrice { get; private set; }
    public int? UnitsPerCarton { get; private set; }
    public decimal? CartonSellingPrice { get; private set; }
    public decimal? CartonPurchasePrice { get; private set; }

    // Navigation properties
    public virtual Category? Category { get; private set; }
    public virtual Supplier? Supplier { get; private set; }
    public virtual Barcode? Barcode { get; private set; }
    public virtual InventoryItem? InventoryItem { get; private set; }
    public virtual ICollection<BarcodeReservation> BarcodeReservations { get; private set; } = new List<BarcodeReservation>();
    public virtual ICollection<BarcodeHistory> BarcodeHistories { get; private set; } = new List<BarcodeHistory>();
    public virtual ICollection<SalesInvoiceItem> SalesInvoiceItems { get; private set; } = new List<SalesInvoiceItem>();

    // EF Core parameterless constructor
    protected Product() { }

    public Product(
        string name,
        int? categoryId,
        int? supplierId,
        decimal defaultPurchasePrice,
        decimal sellingPrice,
        int? unitsPerCarton = null,
        decimal? cartonSellingPrice = null,
        decimal? cartonPurchasePrice = null)
    {
        SetName(name);
        SetCategoryAndSupplier(categoryId, supplierId);
        SetPricing(defaultPurchasePrice, sellingPrice);
        SetCartonSettings(unitsPerCarton, cartonSellingPrice, cartonPurchasePrice);
    }

    public void UpdateDetails(
        string name,
        int? categoryId,
        int? supplierId,
        decimal defaultPurchasePrice,
        decimal sellingPrice,
        int? unitsPerCarton = null,
        decimal? cartonSellingPrice = null,
        decimal? cartonPurchasePrice = null)
    {
        SetName(name);
        SetCategoryAndSupplier(categoryId, supplierId);
        SetPricing(defaultPurchasePrice, sellingPrice);
        SetCartonSettings(unitsPerCarton, cartonSellingPrice, cartonPurchasePrice);
    }

    public void SetCartonSettings(int? unitsPerCarton, decimal? cartonSellingPrice, decimal? cartonPurchasePrice)
    {
        if (unitsPerCarton.HasValue && unitsPerCarton.Value < 2)
        {
            throw new BusinessRuleValidationException("INVALID_UNITS_PER_CARTON", "Units per carton must be at least 2.");
        }

        if (cartonSellingPrice.HasValue && cartonSellingPrice.Value < 0)
        {
            throw new BusinessRuleValidationException("INVALID_CARTON_SELLING_PRICE", "Carton selling price cannot be negative.");
        }

        if (cartonPurchasePrice.HasValue && cartonPurchasePrice.Value < 0)
        {
            throw new BusinessRuleValidationException("INVALID_CARTON_PURCHASE_PRICE", "Carton purchase price cannot be negative.");
        }

        UnitsPerCarton = unitsPerCarton;
        CartonSellingPrice = cartonSellingPrice;
        CartonPurchasePrice = cartonPurchasePrice;
    }

    public void ApplyDefaultUnitsPerCartonIfUnset(int unitsPerCarton)
    {
        if (!UnitsPerCarton.HasValue && unitsPerCarton >= 2)
        {
            UnitsPerCarton = unitsPerCarton;
        }
    }

    private void SetName(string name)
    {
        if (string.IsNullOrWhiteSpace(name))
        {
            throw new BusinessRuleValidationException("PRODUCT_NAME_REQUIRED", "Product name is required.");
        }

        var trimmed = name.Trim();
        if (trimmed.Length < 2 || trimmed.Length > 200)
        {
            throw new BusinessRuleValidationException("INVALID_PRODUCT_NAME_LENGTH", "Product name must be between 2 and 200 characters.");
        }

        Name = trimmed;
    }

    private void SetCategoryAndSupplier(int? categoryId, int? supplierId)
    {
        if (categoryId.HasValue && categoryId.Value <= 0)
        {
            throw new BusinessRuleValidationException("INVALID_CATEGORY_ID", "A valid category ID must be specified.");
        }

        if (supplierId.HasValue && supplierId.Value <= 0)
        {
            throw new BusinessRuleValidationException("INVALID_SUPPLIER_ID", "A valid supplier ID must be specified.");
        }

        CategoryId = categoryId;
        SupplierId = supplierId;
    }

    private void SetPricing(decimal defaultPurchasePrice, decimal sellingPrice)
    {
        if (defaultPurchasePrice < 0)
        {
            throw new BusinessRuleValidationException("INVALID_PURCHASE_PRICE", "Default purchase price cannot be negative.");
        }

        if (sellingPrice < 0)
        {
            throw new BusinessRuleValidationException("INVALID_SELLING_PRICE", "Selling price cannot be negative.");
        }

        DefaultPurchasePrice = defaultPurchasePrice;
        SellingPrice = sellingPrice;
    }
}
