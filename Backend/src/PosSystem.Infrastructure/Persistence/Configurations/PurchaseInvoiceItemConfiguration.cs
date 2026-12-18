using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using PosSystem.Domain.Entities;

namespace PosSystem.Infrastructure.Persistence.Configurations;

public class PurchaseInvoiceItemConfiguration : IEntityTypeConfiguration<PurchaseInvoiceItem>
{
    public void Configure(EntityTypeBuilder<PurchaseInvoiceItem> builder)
    {
        builder.ToTable("PurchaseInvoiceItems", t =>
        {
            t.HasCheckConstraint("CK_PurchaseInvoiceItems_Quantity", "[Quantity] > 0");
            t.HasCheckConstraint("CK_PurchaseInvoiceItems_ActualPurchasePricePerUnit", "[ActualPurchasePricePerUnit] >= 0");
            t.HasCheckConstraint("CK_PurchaseInvoiceItems_CartonQuantity", "[CartonQuantity] IS NULL OR [CartonQuantity] >= 0");
            t.HasCheckConstraint("CK_PurchaseInvoiceItems_LoosePieceQuantity", "[LoosePieceQuantity] IS NULL OR [LoosePieceQuantity] >= 0");
            t.HasCheckConstraint("CK_PurchaseInvoiceItems_UnitsPerCartonSnapshot", "[UnitsPerCartonSnapshot] IS NULL OR [UnitsPerCartonSnapshot] >= 2");
            t.HasCheckConstraint("CK_PurchaseInvoiceItems_CartonPurchasePriceSnapshot", "[CartonPurchasePriceSnapshot] IS NULL OR [CartonPurchasePriceSnapshot] >= 0");
        });

        builder.HasKey(i => i.Id);

        builder.Property(i => i.PurchaseInvoiceId)
            .IsRequired();

        builder.Property(i => i.ProductId)
            .IsRequired();

        builder.Property(i => i.ProductNameSnapshot)
            .HasMaxLength(200)
            .IsRequired();

        builder.Property(i => i.Quantity)
            .IsRequired();

        builder.Property(i => i.ActualPurchasePricePerUnit)
            .HasPrecision(18, 4)
            .IsRequired();

        builder.Property(i => i.LineTotal)
            .HasPrecision(18, 4)
            .IsRequired();

        builder.Property(i => i.CartonQuantity)
            .IsRequired(false);

        builder.Property(i => i.LoosePieceQuantity)
            .IsRequired(false);

        builder.Property(i => i.UnitsPerCartonSnapshot)
            .IsRequired(false);

        builder.Property(i => i.CartonPurchasePriceSnapshot)
            .HasPrecision(18, 4)
            .IsRequired(false);

        builder.HasQueryFilter(i => !i.PurchaseInvoice!.IsDeleted);

        // Indexes
        builder.HasIndex(i => i.PurchaseInvoiceId)
            .HasDatabaseName("IX_PurchaseInvoiceItems_PurchaseInvoiceId");

        builder.HasIndex(i => i.ProductId)
            .HasDatabaseName("IX_PurchaseInvoiceItems_ProductId");

        // Relationships
        builder.HasOne(i => i.PurchaseInvoice)
            .WithMany(p => p.Items)
            .HasForeignKey(i => i.PurchaseInvoiceId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(i => i.Product)
            .WithMany()
            .HasForeignKey(i => i.ProductId)
            .IsRequired(false)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
