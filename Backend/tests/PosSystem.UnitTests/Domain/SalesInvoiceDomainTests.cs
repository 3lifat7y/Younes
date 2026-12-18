using FluentAssertions;
using PosSystem.Domain.Constants;
using PosSystem.Domain.Entities;
using PosSystem.Domain.Exceptions;
using Xunit;

namespace PosSystem.UnitTests.Domain;

public class SalesInvoiceDomainTests
{
    [Fact]
    public void CreateDraft_ShouldInitializeCorrectly()
    {
        var invoice = new SalesInvoice("INV-20261105-0001", 1, DateTime.UtcNow, 10);

        invoice.InvoiceNumber.Should().Be("INV-20261105-0001");
        invoice.CashierUserId.Should().Be(1);
        invoice.CustomerId.Should().Be(10);
        invoice.Status.Should().Be(SalesInvoiceStatus.Draft);
        invoice.PaymentStatus.Should().Be(SalesInvoicePaymentStatus.Unpaid);
        invoice.TotalAmount.Should().Be(0m);
        invoice.PaidAmount.Should().Be(0m);
        invoice.RemainingAmount.Should().Be(0m);
        invoice.CompletedAtUtc.Should().BeNull();
        invoice.Items.Should().BeEmpty();
        invoice.Payments.Should().BeEmpty();
    }

    [Fact]
    public void AddItem_ShouldCalculateLineTotals_WithoutTax()
    {
        var invoice = new SalesInvoice("INV-20261105-0001", 1, DateTime.UtcNow);

        invoice.AddItem(1, "Oud Royal 100ml", 2, 450m);
        invoice.AddItem(2, "Musk Silk 50ml", 1, 300m);

        invoice.Items.Should().HaveCount(2);
        // Total = (2 * 450) + (1 * 300) = 1200 (Zero Tax)
        invoice.TotalAmount.Should().Be(1200m);
        invoice.RemainingAmount.Should().Be(1200m);
        invoice.PaidAmount.Should().Be(0m);
        invoice.PaymentStatus.Should().Be(SalesInvoicePaymentStatus.Unpaid);
    }

    [Fact]
    public void ClearItems_ShouldResetTotals()
    {
        var invoice = new SalesInvoice("INV-20261105-0001", 1, DateTime.UtcNow);
        invoice.AddItem(1, "Oud Royal", 2, 450m);
        invoice.ClearItems();

        invoice.Items.Should().BeEmpty();
        invoice.TotalAmount.Should().Be(0m);
        invoice.RemainingAmount.Should().Be(0m);
    }

    [Fact]
    public void Complete_WhenEmpty_ShouldThrowBusinessRuleValidationException()
    {
        var invoice = new SalesInvoice("INV-20261105-0001", 1, DateTime.UtcNow);

        var act = () => invoice.Complete(DateTime.UtcNow);

        act.Should().Throw<BusinessRuleValidationException>()
            .WithMessage("*without line items*");
    }

    [Fact]
    public void Complete_WithItems_ShouldTransitionToCompleted()
    {
        var invoice = new SalesInvoice("INV-20261105-0001", 1, DateTime.UtcNow);
        invoice.AddItem(1, "Oud Royal", 1, 450m);

        var completionTime = DateTime.UtcNow;
        invoice.Complete(completionTime);

        invoice.Status.Should().Be(SalesInvoiceStatus.Completed);
        invoice.CompletedAtUtc.Should().Be(completionTime);
    }

    [Fact]
    public void AddItem_ToCompletedInvoice_ShouldThrowBusinessRuleValidationException()
    {
        var invoice = new SalesInvoice("INV-20261105-0001", 1, DateTime.UtcNow);
        invoice.AddItem(1, "Oud Royal", 1, 450m);
        invoice.Complete(DateTime.UtcNow);

        var act = () => invoice.AddItem(2, "Musk Silk", 1, 300m);

        act.Should().Throw<BusinessRuleValidationException>()
            .WithMessage("*completed invoice*");
    }

    [Fact]
    public void AddPayment_ToDraftInvoice_ShouldThrowBusinessRuleValidationException()
    {
        var invoice = new SalesInvoice("INV-20261105-0001", 1, DateTime.UtcNow);
        invoice.AddItem(1, "Oud Royal", 1, 450m);

        // Invoice is still Draft: payments must be rejected (Decision 04)
        var act = () => invoice.AddPayment(450m, PaymentMethod.Cash, 1, DateTime.UtcNow);

        act.Should().Throw<BusinessRuleValidationException>()
            .WithMessage("*draft invoice*");
    }

    [Fact]
    public void AddPayment_SubsequentPartialPayment_ShouldUpdateRemainingAmountAndPaymentStatus()
    {
        var invoice = new SalesInvoice("INV-20261105-0001", 1, DateTime.UtcNow);
        invoice.AddItem(1, "Oud Royal", 2, 500m); // Total 1000
        invoice.Complete(DateTime.UtcNow);

        // 1. Partial payment 400
        var payment = invoice.AddPayment(400m, PaymentMethod.Cash, 1, DateTime.UtcNow);

        payment.Amount.Should().Be(400m);
        payment.PaymentMethod.Should().Be(PaymentMethod.Cash);
        invoice.PaidAmount.Should().Be(400m);
        invoice.RemainingAmount.Should().Be(600m);
        invoice.PaymentStatus.Should().Be(SalesInvoicePaymentStatus.PartiallyPaid);

        // 2. Second partial payment 300
        invoice.AddPayment(300m, PaymentMethod.ElectronicWallet, 1, DateTime.UtcNow);

        invoice.PaidAmount.Should().Be(700m);
        invoice.RemainingAmount.Should().Be(300m);
        invoice.PaymentStatus.Should().Be(SalesInvoicePaymentStatus.PartiallyPaid);

        // 3. Final settlement 300
        invoice.AddPayment(300m, PaymentMethod.Cash, 1, DateTime.UtcNow);

        invoice.PaidAmount.Should().Be(1000m);
        invoice.RemainingAmount.Should().Be(0m);
        invoice.PaymentStatus.Should().Be(SalesInvoicePaymentStatus.Paid);
    }

    [Fact]
    public void AddPayment_WhenOverpayment_ShouldThrowBusinessRuleValidationException()
    {
        var invoice = new SalesInvoice("INV-20261105-0001", 1, DateTime.UtcNow);
        invoice.AddItem(1, "Oud Royal", 1, 500m);
        invoice.Complete(DateTime.UtcNow);

        // Attempt to pay 600 against 500 remaining
        var act = () => invoice.AddPayment(600m, PaymentMethod.Cash, 1, DateTime.UtcNow);

        act.Should().Throw<BusinessRuleValidationException>()
            .WithMessage("*exceeds remaining balance*");
    }

    [Fact]
    public void AddPayment_WhenAlreadyFullyPaid_ShouldThrowBusinessRuleValidationException()
    {
        var invoice = new SalesInvoice("INV-20261105-0001", 1, DateTime.UtcNow);
        invoice.AddItem(1, "Oud Royal", 1, 500m);
        invoice.Complete(DateTime.UtcNow);
        invoice.AddPayment(500m, PaymentMethod.Cash, 1, DateTime.UtcNow);

        // Attempt further payment
        var act = () => invoice.AddPayment(50m, PaymentMethod.Cash, 1, DateTime.UtcNow);

        act.Should().Throw<BusinessRuleValidationException>()
            .WithMessage("*already fully paid*");
    }

    [Fact]
    public void SetDiscountAmount_ShouldDeductFromTotalAndRemaining()
    {
        var invoice = new SalesInvoice("INV-20261218-0001", 1, DateTime.UtcNow);
        invoice.AddItem(1, "Oud Royal", 2, 500m); // Subtotal = 1000
        invoice.SetDiscountAmount(150m);

        invoice.DiscountAmount.Should().Be(150m);
        invoice.TotalAmount.Should().Be(850m);
        invoice.RemainingAmount.Should().Be(850m);
    }

    [Fact]
    public void SetDiscountAmount_WhenNegative_ShouldThrowBusinessRuleValidationException()
    {
        var invoice = new SalesInvoice("INV-20261218-0002", 1, DateTime.UtcNow);
        invoice.AddItem(1, "Oud Royal", 1, 500m);

        var act = () => invoice.SetDiscountAmount(-10m);

        act.Should().Throw<BusinessRuleValidationException>()
            .WithMessage("*cannot be negative*");
    }

    [Fact]
    public void Complete_WhenDiscountExceedsSubtotal_ShouldThrowBusinessRuleValidationException()
    {
        var invoice = new SalesInvoice("INV-20261218-0003", 1, DateTime.UtcNow);
        invoice.AddItem(1, "Oud Royal", 1, 200m);
        invoice.SetDiscountAmount(250m);

        var act = () => invoice.Complete(DateTime.UtcNow);

        act.Should().Throw<BusinessRuleValidationException>()
            .WithMessage("*exceed invoice subtotal*");
    }

    [Fact]
    public void AddItem_AsCarton_ShouldTrackUnitTypeUnitsPerPackAndTotalPieces()
    {
        var invoice = new SalesInvoice("INV-CARTON-SALE-01", 1, DateTime.UtcNow);
        invoice.AddItem(1, "Oud Royal", 2, 1800m, 100m, SalesInvoiceItem.UnitCarton, 12);

        var item = invoice.Items.Single();
        item.UnitType.Should().Be(SalesInvoiceItem.UnitCarton);
        item.UnitsPerPack.Should().Be(12);
        item.TotalPiecesSold.Should().Be(24);
        item.LineTotal.Should().Be(3600m);
        invoice.TotalAmount.Should().Be(3600m);
    }

    [Fact]
    public void AddItem_AsCartonWithInvalidUnitsPerPack_ShouldThrowBusinessRuleValidationException()
    {
        var invoice = new SalesInvoice("INV-CARTON-SALE-02", 1, DateTime.UtcNow);

        var act = () => invoice.AddItem(1, "Oud Royal", 1, 500m, 100m, SalesInvoiceItem.UnitCarton, 1);

        act.Should().Throw<BusinessRuleValidationException>()
            .WithMessage("*at least 2*");
    }
}
