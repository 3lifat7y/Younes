using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using FluentAssertions;
using PosSystem.Api.Controllers;
using PosSystem.Application.Features.Auth.DTOs;
using PosSystem.Application.Features.Inventory.DTOs;
using PosSystem.Application.Features.Pos.DTOs;
using PosSystem.Application.Features.Products.Commands.CreateProduct;
using PosSystem.Application.Features.Products.DTOs;
using PosSystem.Application.Features.Purchases.Commands.CreatePurchaseInvoice;
using PosSystem.Application.Features.Purchases.DTOs;
using PosSystem.Application.Features.Returns.Commands;
using PosSystem.Application.Features.Returns.DTOs;
using PosSystem.Application.Features.Sales.DTOs;
using PosSystem.Application.Features.Suppliers.Commands.CreateSupplier;
using PosSystem.Application.Features.Suppliers.DTOs;
using Xunit;

namespace PosSystem.IntegrationTests;

public class CartonAndRetailWorkflowTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly HttpClient _client;

    public CartonAndRetailWorkflowTests(CustomWebApplicationFactory factory)
    {
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task EndToEnd_ReceiveCartonsAndLoose_SellCartonAndPiecesWithDiscount_VerifyProfitAndReturn()
    {
        var token = await AuthenticateAsync("admin", "Admin@123456");

        // 1. Create Supplier & Product (NO carton defaults initially!)
        var supRes = await _client.SendAsync(CreateAuthorizedRequest(
            HttpMethod.Post,
            "/api/v1/suppliers",
            token,
            new CreateSupplierCommand($"Carton Supplier {Guid.NewGuid():N}"[..24], "01012345678", null)));
        supRes.StatusCode.Should().Be(HttpStatusCode.Created);
        var supplier = (await supRes.Content.ReadFromJsonAsync<SupplierDto>())!;

        var prodRes = await _client.SendAsync(CreateAuthorizedRequest(
            HttpMethod.Post,
            "/api/v1/products",
            token,
            new CreateProductCommand($"Carton Perfume {Guid.NewGuid():N}"[..24], null, supplier.Id, 100m, 175m)));
        prodRes.StatusCode.Should().Be(HttpStatusCode.Created);
        var product = (await prodRes.Content.ReadFromJsonAsync<ProductDto>())!;
        product.UnitsPerCarton.Should().BeNull();

        // 2. Receive Purchase Invoice: 2 cartons × 12 + 3 loose = 27 pieces (cost 100/piece, carton 1200)
        var purRes = await _client.SendAsync(CreateAuthorizedRequest(
            HttpMethod.Post,
            "/api/v1/purchases",
            token,
            new CreatePurchaseInvoiceCommand(
                $"PI-CARTON-{Guid.NewGuid():N}"[..20],
                supplier.Id,
                DateTime.UtcNow,
                new List<PurchaseItemInputDto>
                {
                    new(product.Id, 27, 100m, CartonQuantity: 2, LoosePieceQuantity: 3, UnitsPerCartonSnapshot: 12, CartonPurchasePriceSnapshot: 1200m)
                })));
        purRes.StatusCode.Should().Be(HttpStatusCode.Created);
        var purchase = (await purRes.Content.ReadFromJsonAsync<PurchaseInvoiceDto>())!;

        var confirmRes = await _client.SendAsync(CreateAuthorizedRequest(
            HttpMethod.Post,
            $"/api/v1/purchases/{purchase.Id}/confirm-receiving",
            token));
        confirmRes.StatusCode.Should().Be(HttpStatusCode.OK);

        // Verify inventory == 27 and Product.UnitsPerCarton auto-saved to 12!
        var stockRes = await _client.SendAsync(CreateAuthorizedRequest(
            HttpMethod.Get,
            $"/api/v1/inventory/by-product/{product.Id}",
            token));
        stockRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var stockAfterPurchase = (await stockRes.Content.ReadFromJsonAsync<ProductStockDto>())!;
        stockAfterPurchase.AvailableQuantity.Should().Be(27);
        stockAfterPurchase.UnitsPerCarton.Should().Be(12);

        // 3. Sell 1 carton (×12 = 12×175 = 2100) + 2 pieces (2×175 = 350) with 50 EGP discount => Total = 2400
        var draftRes = await _client.SendAsync(CreateAuthorizedRequest(
            HttpMethod.Post,
            "/api/v1/pos/drafts",
            token,
            new SaveSalesDraftRequest(
                null,
                new List<DraftItemInput>
                {
                    new(product.Id, 1, "Carton", 12),
                    new(product.Id, 2, "Piece", 1)
                },
                DiscountAmount: 50m)));
        draftRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var draft = (await draftRes.Content.ReadFromJsonAsync<SalesInvoiceDraftDto>())!;
        draft.TotalAmount.Should().Be(2400m);
        draft.DiscountAmount.Should().Be(50m);

        var completeRes = await _client.SendAsync(CreateAuthorizedRequest(
            HttpMethod.Post,
            $"/api/v1/pos/drafts/{draft.Id}/complete",
            token,
            new CompleteSaleRequest(new List<PaymentInput> { new(2400m, "Cash") }, 50m)));
        completeRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var completed = (await completeRes.Content.ReadFromJsonAsync<CompleteSaleResultDto>())!;

        // Verify inventory deducted by 12 + 2 = 14 => 27 - 14 = 13
        var stockAfterSaleRes = await _client.SendAsync(CreateAuthorizedRequest(
            HttpMethod.Get,
            $"/api/v1/inventory/by-product/{product.Id}",
            token));
        var stockAfterSale = (await stockAfterSaleRes.Content.ReadFromJsonAsync<ProductStockDto>())!;
        stockAfterSale.AvailableQuantity.Should().Be(13);

        // 4. Verify exact profit: (2100 - 100*12) + (350 - 100*2) - 50 = 900 + 150 - 50 = 1000
        var detailsRes = await _client.SendAsync(CreateAuthorizedRequest(
            HttpMethod.Get,
            $"/api/v1/sales/{completed.Id}/details",
            token));
        detailsRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var details = (await detailsRes.Content.ReadFromJsonAsync<SalesInvoiceDetailsDto>())!;
        details.DiscountAmount.Should().Be(50m);
        details.TotalProfit.Should().Be(1000m);

        // 5. Verify simple thermal receipt shows carton label and does NOT leak discount
        var receiptRes = await _client.SendAsync(CreateAuthorizedRequest(
            HttpMethod.Get,
            $"/api/v1/pos/invoices/{completed.Id}/receipt",
            token));
        receiptRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var receipt = (await receiptRes.Content.ReadFromJsonAsync<SimpleSalesReceiptDto>())!;
        receipt.Items.Should().Contain(i => i.ProductName.Contains("كرتونة ×12"));
        receipt.TotalAmount.Should().Be(2400m);

        // 6. Return the 1 carton => inventory restored by +12 => 13 + 12 = 25
        var lookupRes = await _client.SendAsync(CreateAuthorizedRequest(
            HttpMethod.Get,
            $"/api/v1/returns/lookup-invoice/{completed.Id}",
            token));
        lookupRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var returnLookup = (await lookupRes.Content.ReadFromJsonAsync<ReturnableInvoiceLookupDto>())!;
        returnLookup.DiscountAmount.Should().Be(50m);
        var cartonLine = returnLookup.Items.Single(i => i.UnitType == "Carton");
        cartonLine.UnitsPerPack.Should().Be(12);

        var returnRes = await _client.SendAsync(CreateAuthorizedRequest(
            HttpMethod.Post,
            "/api/v1/returns",
            token,
            new ProcessSaleReturnCommand(
                completed.Id,
                "Cash",
                "مرتجع كرتونة",
                new List<ProcessReturnItemInput> { new(cartonLine.SalesInvoiceItemId, 1) })));
        returnRes.StatusCode.Should().Be(HttpStatusCode.OK);

        var stockAfterReturnRes = await _client.SendAsync(CreateAuthorizedRequest(
            HttpMethod.Get,
            $"/api/v1/inventory/by-product/{product.Id}",
            token));
        var stockAfterReturn = (await stockAfterReturnRes.Content.ReadFromJsonAsync<ProductStockDto>())!;
        stockAfterReturn.AvailableQuantity.Should().Be(25);
    }

    [Fact]
    public async Task CreatePurchaseInvoice_IgnoresClientPrice_AndAutoCalculatesFromProductCatalog()
    {
        var token = await AuthenticateAsync("admin", "Admin@123456");

        var supRes = await _client.SendAsync(CreateAuthorizedRequest(
            HttpMethod.Post,
            "/api/v1/suppliers",
            token,
            new CreateSupplierCommand($"AutoPrice Sup {Guid.NewGuid():N}"[..24], "01012345679", null)));
        supRes.StatusCode.Should().Be(HttpStatusCode.Created);
        var supplier = (await supRes.Content.ReadFromJsonAsync<SupplierDto>())!;

        // Product A: DefaultPurchasePrice = 500, no custom CartonPurchasePrice
        var prodARes = await _client.SendAsync(CreateAuthorizedRequest(
            HttpMethod.Post,
            "/api/v1/products",
            token,
            new CreateProductCommand($"AutoPrice Piece {Guid.NewGuid():N}"[..24], null, supplier.Id, 500m, 700m, UnitsPerCarton: 12)));
        prodARes.StatusCode.Should().Be(HttpStatusCode.Created);
        var prodA = (await prodARes.Content.ReadFromJsonAsync<ProductDto>())!;

        // Product B: DefaultPurchasePrice = 100, explicit CartonPurchasePrice = 1000
        var prodBRes = await _client.SendAsync(CreateAuthorizedRequest(
            HttpMethod.Post,
            "/api/v1/products",
            token,
            new CreateProductCommand($"AutoPrice Carton {Guid.NewGuid():N}"[..24], null, supplier.Id, 100m, 150m, UnitsPerCarton: 12, CartonPurchasePrice: 1000m)));
        prodBRes.StatusCode.Should().Be(HttpStatusCode.Created);
        var prodB = (await prodBRes.Content.ReadFromJsonAsync<ProductDto>())!;

        // Send bogus client prices (999m / 0m) — backend must use Product prices!
        var purRes = await _client.SendAsync(CreateAuthorizedRequest(
            HttpMethod.Post,
            "/api/v1/purchases",
            token,
            new CreatePurchaseInvoiceCommand(
                $"PI-AUTO-{Guid.NewGuid():N}"[..20],
                supplier.Id,
                DateTime.UtcNow,
                new List<PurchaseItemInputDto>
                {
                    new(prodA.Id, 24, ActualPurchasePricePerUnit: 999m, CartonQuantity: 2, LoosePieceQuantity: 0, UnitsPerCartonSnapshot: 12),
                    new(prodB.Id, 26, ActualPurchasePricePerUnit: 0m, CartonQuantity: 2, LoosePieceQuantity: 2, UnitsPerCartonSnapshot: 12)
                })));
        purRes.StatusCode.Should().Be(HttpStatusCode.Created);
        var purchase = (await purRes.Content.ReadFromJsonAsync<PurchaseInvoiceDto>())!;

        var lineA = purchase.Items.Single(i => i.ProductId == prodA.Id);
        lineA.ActualPurchasePricePerUnit.Should().Be(500m);
        lineA.LineTotal.Should().Be(12000m); // 24 * 500
        lineA.CartonPurchasePriceSnapshot.Should().Be(6000m); // auto 12 * 500

        var lineB = purchase.Items.Single(i => i.ProductId == prodB.Id);
        lineB.LineTotal.Should().Be(2200m); // (2 * 1000) + (2 * 100)
        lineB.CartonPurchasePriceSnapshot.Should().Be(1000m);

        purchase.TotalAmount.Should().Be(14200m);
    }

    private async Task<string> AuthenticateAsync(string username, string password)
    {
        var response = await _client.PostAsJsonAsync("/api/v1/auth/login", new LoginRequest("01004799796", "Admin@123456"));
        response.EnsureSuccessStatusCode();
        var result = await response.Content.ReadFromJsonAsync<LoginResponseDto>();
        return result!.Token;
    }

    private static HttpRequestMessage CreateAuthorizedRequest(HttpMethod method, string url, string token, object? body = null)
    {
        var request = new HttpRequestMessage(method, url);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        if (body != null)
        {
            request.Content = JsonContent.Create(body);
        }
        return request;
    }
}
