using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace PosSystem.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddCartonAndRetailUnitSupport : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "UnitType",
                table: "SalesInvoiceItems",
                type: "nvarchar(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "Piece");

            migrationBuilder.AddColumn<int>(
                name: "UnitsPerPack",
                table: "SalesInvoiceItems",
                type: "int",
                nullable: false,
                defaultValue: 1);

            migrationBuilder.AddColumn<decimal>(
                name: "CartonPurchasePriceSnapshot",
                table: "PurchaseInvoiceItems",
                type: "decimal(18,4)",
                precision: 18,
                scale: 4,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "CartonQuantity",
                table: "PurchaseInvoiceItems",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "LoosePieceQuantity",
                table: "PurchaseInvoiceItems",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "UnitsPerCartonSnapshot",
                table: "PurchaseInvoiceItems",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "CartonPurchasePrice",
                table: "Products",
                type: "decimal(18,4)",
                precision: 18,
                scale: 4,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "CartonSellingPrice",
                table: "Products",
                type: "decimal(18,4)",
                precision: 18,
                scale: 4,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "UnitsPerCarton",
                table: "Products",
                type: "int",
                nullable: true);

            migrationBuilder.AddCheckConstraint(
                name: "CK_SalesInvoiceItems_UnitsPerPack",
                table: "SalesInvoiceItems",
                sql: "[UnitsPerPack] >= 1");

            migrationBuilder.AddCheckConstraint(
                name: "CK_PurchaseInvoiceItems_CartonPurchasePriceSnapshot",
                table: "PurchaseInvoiceItems",
                sql: "[CartonPurchasePriceSnapshot] IS NULL OR [CartonPurchasePriceSnapshot] >= 0");

            migrationBuilder.AddCheckConstraint(
                name: "CK_PurchaseInvoiceItems_CartonQuantity",
                table: "PurchaseInvoiceItems",
                sql: "[CartonQuantity] IS NULL OR [CartonQuantity] >= 0");

            migrationBuilder.AddCheckConstraint(
                name: "CK_PurchaseInvoiceItems_LoosePieceQuantity",
                table: "PurchaseInvoiceItems",
                sql: "[LoosePieceQuantity] IS NULL OR [LoosePieceQuantity] >= 0");

            migrationBuilder.AddCheckConstraint(
                name: "CK_PurchaseInvoiceItems_UnitsPerCartonSnapshot",
                table: "PurchaseInvoiceItems",
                sql: "[UnitsPerCartonSnapshot] IS NULL OR [UnitsPerCartonSnapshot] >= 2");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Products_CartonPurchasePrice",
                table: "Products",
                sql: "[CartonPurchasePrice] IS NULL OR [CartonPurchasePrice] >= 0");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Products_CartonSellingPrice",
                table: "Products",
                sql: "[CartonSellingPrice] IS NULL OR [CartonSellingPrice] >= 0");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Products_UnitsPerCarton",
                table: "Products",
                sql: "[UnitsPerCarton] IS NULL OR [UnitsPerCarton] >= 2");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_SalesInvoiceItems_UnitsPerPack",
                table: "SalesInvoiceItems");

            migrationBuilder.DropCheckConstraint(
                name: "CK_PurchaseInvoiceItems_CartonPurchasePriceSnapshot",
                table: "PurchaseInvoiceItems");

            migrationBuilder.DropCheckConstraint(
                name: "CK_PurchaseInvoiceItems_CartonQuantity",
                table: "PurchaseInvoiceItems");

            migrationBuilder.DropCheckConstraint(
                name: "CK_PurchaseInvoiceItems_LoosePieceQuantity",
                table: "PurchaseInvoiceItems");

            migrationBuilder.DropCheckConstraint(
                name: "CK_PurchaseInvoiceItems_UnitsPerCartonSnapshot",
                table: "PurchaseInvoiceItems");

            migrationBuilder.DropCheckConstraint(
                name: "CK_Products_CartonPurchasePrice",
                table: "Products");

            migrationBuilder.DropCheckConstraint(
                name: "CK_Products_CartonSellingPrice",
                table: "Products");

            migrationBuilder.DropCheckConstraint(
                name: "CK_Products_UnitsPerCarton",
                table: "Products");

            migrationBuilder.DropColumn(
                name: "UnitType",
                table: "SalesInvoiceItems");

            migrationBuilder.DropColumn(
                name: "UnitsPerPack",
                table: "SalesInvoiceItems");

            migrationBuilder.DropColumn(
                name: "CartonPurchasePriceSnapshot",
                table: "PurchaseInvoiceItems");

            migrationBuilder.DropColumn(
                name: "CartonQuantity",
                table: "PurchaseInvoiceItems");

            migrationBuilder.DropColumn(
                name: "LoosePieceQuantity",
                table: "PurchaseInvoiceItems");

            migrationBuilder.DropColumn(
                name: "UnitsPerCartonSnapshot",
                table: "PurchaseInvoiceItems");

            migrationBuilder.DropColumn(
                name: "CartonPurchasePrice",
                table: "Products");

            migrationBuilder.DropColumn(
                name: "CartonSellingPrice",
                table: "Products");

            migrationBuilder.DropColumn(
                name: "UnitsPerCarton",
                table: "Products");
        }
    }
}
