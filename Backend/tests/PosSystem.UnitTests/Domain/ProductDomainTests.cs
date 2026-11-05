using FluentAssertions;
using PosSystem.Domain.Entities;
using PosSystem.Domain.Exceptions;
using Xunit;

namespace PosSystem.UnitTests.Domain;

public class ProductDomainTests
{
    [Fact]
    public void CreateProduct_WithValidData_ShouldInitializeCorrectly()
    {
        var product = new Product("Oud Al-Malaki", categoryId: 2, supplierId: 3, defaultPurchasePrice: 150m, sellingPrice: 300m);

        product.Name.Should().Be("Oud Al-Malaki");
        product.CategoryId.Should().Be(2);
        product.SupplierId.Should().Be(3);
        product.DefaultPurchasePrice.Should().Be(150m);
        product.SellingPrice.Should().Be(300m);
        product.Barcode.Should().BeNull();
        product.IsDeleted.Should().BeFalse();
    }

    [Fact]
    public void CreateProduct_WithNegativePrice_ShouldThrowBusinessRuleValidationException()
    {
        var act = () => new Product("Oud Al-Malaki", categoryId: 1, supplierId: 1, defaultPurchasePrice: -10m, sellingPrice: 100m);
        act.Should().Throw<BusinessRuleValidationException>();
    }

    [Fact]
    public void UpdateDetails_WithValidData_ShouldUpdateCorrectly()
    {
        var product = new Product("Old Name", 1, 1, 100m, 200m);
        product.UpdateDetails("New Name", 2, 3, 120m, 250m);

        product.Name.Should().Be("New Name");
        product.CategoryId.Should().Be(2);
        product.SupplierId.Should().Be(3);
        product.DefaultPurchasePrice.Should().Be(120m);
        product.SellingPrice.Should().Be(250m);
    }
}
