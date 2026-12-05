using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using NSubstitute;
using PosSystem.Application.Common.Interfaces;
using PosSystem.Application.Features.Pos.Queries.GetDailySummary;
using PosSystem.Application.Features.Pos.Queries.GetTodayInvoices;
using PosSystem.Application.Features.Returns.Commands;
using PosSystem.Application.Features.Returns.DTOs;
using PosSystem.Application.Features.Returns.Queries;
using PosSystem.Application.Features.Sales.Queries.GetSalesInvoiceDetails;
using PosSystem.Application.Features.Sales.Queries.GetSalesInvoices;
using PosSystem.Domain.Constants;
using PosSystem.Domain.Entities;
using PosSystem.Infrastructure.Persistence;
using PosSystem.Infrastructure.Persistence.Interceptors;
using PosSystem.Infrastructure.Services;
using Xunit;

namespace PosSystem.UnitTests.Application;

public class ReturnManagementFinancialConsistencyTests
{
    private (ApplicationDbContext Context, IInventoryService InventoryService, ICurrentUserService CurrentUserService, IReturnInvoiceNumberGenerator ReturnGenerator, ITimeZoneService TimeZoneService) CreateTestSetup()
    {
        var dbName = "ReturnFinancialTestDb_" + Guid.NewGuid();
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(dbName)
            .ConfigureWarnings(w => w.Ignore(Microsoft.EntityFrameworkCore.Diagnostics.InMemoryEventId.TransactionIgnoredWarning))
            .Options;

        var mockCurrentUserService = Substitute.For<ICurrentUserService>();
        mockCurrentUserService.UserId.Returns(1);

        var dateTimeProvider = new DateTimeProvider();
        var interceptor = new AuditableEntitySaveChangesInterceptor(mockCurrentUserService, dateTimeProvider);

        var context = new ApplicationDbContext(options, interceptor);
        var inventoryService = new InventoryService(context);
        var timeZoneService = new TimeZoneService();

        var returnNumberGenerator = Substitute.For<IReturnInvoiceNumberGenerator>();
        var counter = 0;
        returnNumberGenerator.GenerateReturnNumberAsync(Arg.Any<CancellationToken>())
            .Returns(_ => Task.FromResult($"RET-20261205-{++counter:D4}"));

        return (context, inventoryService, mockCurrentUserService, returnNumberGenerator, timeZoneService);
    }

    private static async Task<(AppUser User, Product ProductA, Product ProductB)> SeedCatalogAsync(ApplicationDbContext context)
    {
        var user = new AppUser("cashier1", "01000000000", "Cashier One", "hash", "User");
        context.AppUsers.Add(user);

        var category = new Category("Perfumes");
        context.Categories.Add(category);
        await context.SaveChangesAsync();

        var productA = new Product("Perfume A", category.Id, null, 300m, 500m);
        var productB = new Product("Perfume B", category.Id, null, 100m, 200m);
        context.Products.AddRange(productA, productB);
        await context.SaveChangesAsync();

        context.InventoryItems.AddRange(
            new InventoryItem(productA.Id, 10, DateTime.UtcNow),
            new InventoryItem(productB.Id, 10, DateTime.UtcNow));
        await context.SaveChangesAsync();

        return (user, productA, productB);
    }

    [Fact]
    public async Task PartialCashReturn_ShouldDeductFromDashboardSalesAndCash_AndReflectInHistoryAndDetails()
    {
        var (context, inventoryService, currentUserService, returnGen, tz) = CreateTestSetup();
        var (user, productA, productB) = await SeedCatalogAsync(context);

        var now = DateTime.UtcNow;
        var invoice = new SalesInvoice("INV-20261205-0001", user.Id, now);
        invoice.AddItem(productA.Id, productA.Name, 2, 500m, 300m); // 1000
        invoice.AddItem(productB.Id, productB.Name, 1, 200m, 100m); // 200
        invoice.Complete(now, user.Id);
        invoice.AddPayment(1200m, PaymentMethod.Cash, user.Id, now);

        context.SalesInvoices.Add(invoice);
        await context.SaveChangesAsync();

        var itemA = invoice.Items.First(i => i.ProductId == productA.Id);

        // Return 1 unit of ProductA (500 EGP cash refund)
        var cmdHandler = new ProcessSaleReturnCommandHandler(context, inventoryService, returnGen, currentUserService);
        var returnResult = await cmdHandler.Handle(new ProcessSaleReturnCommand(
            invoice.Id,
            PaymentMethod.Cash,
            "Damaged bottle",
            new List<ProcessReturnItemInput> { new(itemA.Id, 1) }), CancellationToken.None);

        returnResult.TotalRefundAmount.Should().Be(500m);
        returnResult.CashRefundAmount.Should().Be(500m);
        returnResult.BalanceReductionAmount.Should().Be(0m);

        // 1. Dashboard Daily Summary: 1200 - 500 = 700 for both TotalSales and CashPaymentsTotal
        var dailySummary = await new GetDailySummaryQueryHandler(context).Handle(new GetDailySummaryQuery(), CancellationToken.None);
        dailySummary.TotalSalesAmount.Should().Be(700m);
        dailySummary.CashPaymentsTotal.Should().Be(700m);
        dailySummary.TotalPaidAmount.Should().Be(700m);
        dailySummary.TotalReturnsAmount.Should().Be(500m);

        // 2. Dashboard Today Invoices
        var todayInvoices = await new GetTodayInvoicesQueryHandler(context).Handle(new GetTodayInvoicesQuery(), CancellationToken.None);
        todayInvoices.Should().HaveCount(1);
        todayInvoices[0].TotalAmount.Should().Be(700m);
        todayInvoices[0].OriginalTotalAmount.Should().Be(1200m);
        todayInvoices[0].TotalRefundAmount.Should().Be(500m);
        todayInvoices[0].HasReturns.Should().BeTrue();

        // 3. Sales History
        var salesHistory = await new GetSalesInvoicesQueryHandler(context, tz)
            .Handle(new GetSalesInvoicesQuery(Period: "daily"), CancellationToken.None);
        salesHistory.PeriodTotalAmount.Should().Be(700m);
        salesHistory.Invoices.Should().HaveCount(1);
        salesHistory.Invoices[0].TotalAmount.Should().Be(700m);
        salesHistory.Invoices[0].OriginalTotalAmount.Should().Be(1200m);
        salesHistory.Invoices[0].TotalRefundAmount.Should().Be(500m);
        salesHistory.Invoices[0].HasReturns.Should().BeTrue();

        // 4. Sales Invoice Details
        var details = await new GetSalesInvoiceDetailsQueryHandler(context, tz)
            .Handle(new GetSalesInvoiceDetailsQuery(invoice.Id), CancellationToken.None);
        details.TotalAmount.Should().Be(700m);
        details.OriginalTotalAmount.Should().Be(1200m);
        details.TotalRefundAmount.Should().Be(500m);
        details.HasReturns.Should().BeTrue();
        details.Returns.Should().HaveCount(1);
        details.Returns![0].Items.Should().HaveCount(1);
        details.Returns[0].Items![0].ProductName.Should().Be("Perfume A");
        details.Returns[0].Items![0].QuantityReturned.Should().Be(1);
        details.Returns[0].Items![0].LineTotalRefund.Should().Be(500m);

        // 5. Returns History List
        var returnsList = await new GetReturnsListQueryHandler(context, tz)
            .Handle(new GetReturnsListQuery(), CancellationToken.None);
        returnsList.Items.Should().HaveCount(1);
        returnsList.Items[0].SalesInvoiceId.Should().Be(invoice.Id);
        returnsList.Items[0].Items.Should().HaveCount(1);
        returnsList.Items[0].Items![0].QuantityReturned.Should().Be(1);
    }

    [Fact]
    public async Task MultiplePartialReturns_BecomingFullReturn_ShouldAvoidDoubleCountingAndZeroOutNetTotals()
    {
        var (context, inventoryService, currentUserService, returnGen, tz) = CreateTestSetup();
        var (user, productA, productB) = await SeedCatalogAsync(context);

        var now = DateTime.UtcNow;
        var invoice = new SalesInvoice("INV-20261205-0002", user.Id, now);
        invoice.AddItem(productA.Id, productA.Name, 1, 500m, 300m);
        invoice.AddItem(productB.Id, productB.Name, 1, 200m, 100m);
        invoice.Complete(now, user.Id);
        invoice.AddPayment(700m, PaymentMethod.Cash, user.Id, now);

        context.SalesInvoices.Add(invoice);
        await context.SaveChangesAsync();

        var itemA = invoice.Items.First(i => i.ProductId == productA.Id);
        var itemB = invoice.Items.First(i => i.ProductId == productB.Id);

        var cmdHandler = new ProcessSaleReturnCommandHandler(context, inventoryService, returnGen, currentUserService);

        // Return 1: Product A (500)
        await cmdHandler.Handle(new ProcessSaleReturnCommand(
            invoice.Id, PaymentMethod.Cash, "Return 1",
            new List<ProcessReturnItemInput> { new(itemA.Id, 1) }), CancellationToken.None);

        // Return 2: Product B (200)
        await cmdHandler.Handle(new ProcessSaleReturnCommand(
            invoice.Id, PaymentMethod.Cash, "Return 2",
            new List<ProcessReturnItemInput> { new(itemB.Id, 1) }), CancellationToken.None);

        var dailySummary = await new GetDailySummaryQueryHandler(context).Handle(new GetDailySummaryQuery(), CancellationToken.None);
        dailySummary.TotalSalesAmount.Should().Be(0m);
        dailySummary.CashPaymentsTotal.Should().Be(0m);
        dailySummary.TotalReturnsAmount.Should().Be(700m);

        var details = await new GetSalesInvoiceDetailsQueryHandler(context, tz)
            .Handle(new GetSalesInvoiceDetailsQuery(invoice.Id), CancellationToken.None);
        details.TotalAmount.Should().Be(0m);
        details.OriginalTotalAmount.Should().Be(700m);
        details.TotalRefundAmount.Should().Be(700m);
        details.Returns.Should().HaveCount(2);
    }

    [Fact]
    public async Task ReturnOnCreditInvoice_ShouldReduceTotalSales_WithoutReducingCashReceiptsForDebtOffset()
    {
        var (context, inventoryService, currentUserService, returnGen, _) = CreateTestSetup();
        var (user, productA, _) = await SeedCatalogAsync(context);

        var customer = new Customer("Credit Customer", "01000000001");
        context.Customers.Add(customer);
        await context.SaveChangesAsync();

        var now = DateTime.UtcNow;
        var invoice = new SalesInvoice("INV-20261205-0003", user.Id, now, customer.Id);
        invoice.AddItem(productA.Id, productA.Name, 2, 500m, 300m); // 1000
        invoice.Complete(now, user.Id);
        invoice.AddPayment(400m, PaymentMethod.Cash, user.Id, now); // Paid 400, Remaining 600
        customer.AdjustBalance(600m);

        context.SalesInvoices.Add(invoice);
        await context.SaveChangesAsync();

        var itemA = invoice.Items.First();

        // Return 1 unit (500) -> reduces remaining 600 to 100, cashRefund = 0
        var cmdHandler = new ProcessSaleReturnCommandHandler(context, inventoryService, returnGen, currentUserService);
        var result = await cmdHandler.Handle(new ProcessSaleReturnCommand(
            invoice.Id, PaymentMethod.Cash, "Credit return",
            new List<ProcessReturnItemInput> { new(itemA.Id, 1) }), CancellationToken.None);

        result.BalanceReductionAmount.Should().Be(500m);
        result.CashRefundAmount.Should().Be(0m);

        var dailySummary = await new GetDailySummaryQueryHandler(context).Handle(new GetDailySummaryQuery(), CancellationToken.None);
        dailySummary.TotalSalesAmount.Should().Be(500m); // 1000 - 500
        dailySummary.CashPaymentsTotal.Should().Be(400m); // Still 400 because no cash left the drawer
        dailySummary.TotalRemainingAmount.Should().Be(100m); // 600 - 500
    }
}
