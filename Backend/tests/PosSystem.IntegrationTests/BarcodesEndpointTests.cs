using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using FluentAssertions;
using PosSystem.Api.Controllers;
using PosSystem.Application.Features.Auth.Commands.Login;
using PosSystem.Application.Features.Auth.DTOs;
using PosSystem.Application.Features.Barcodes.DTOs;
using PosSystem.Application.Features.Categories.Commands.CreateCategory;
using PosSystem.Application.Features.Categories.DTOs;
using PosSystem.Application.Features.Products.Commands.CreateProduct;
using PosSystem.Application.Features.Products.DTOs;
using PosSystem.Application.Features.Suppliers.Commands.CreateSupplier;
using PosSystem.Application.Features.Suppliers.DTOs;
using Xunit;

namespace PosSystem.IntegrationTests;

public class BarcodesEndpointTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly HttpClient _client;

    public BarcodesEndpointTests(CustomWebApplicationFactory factory)
    {
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task GenerateBarcode_Initial_ShouldAssignSequentialCode128_AndMarkNewlyAssignedTrue()
    {
        var token = await AuthenticateAsync("admin", "Admin@123456");
        var productId = await CreateProductAsync(token);

        var req = CreateAuthorizedRequest(HttpMethod.Post, $"/api/v1/products/{productId}/barcode", token, new GenerateBarcodeRequest());
        var res = await _client.SendAsync(req);

        res.StatusCode.Should().Be(HttpStatusCode.OK);
        var barcode = await res.Content.ReadFromJsonAsync<BarcodeDto>();
        barcode.Should().NotBeNull();
        barcode!.ProductId.Should().Be(productId);
        barcode.BarcodeFormat.Should().Be("CODE_128");
        barcode.BarcodeNumber.Should().NotBeNullOrWhiteSpace();
        long.Parse(barcode.BarcodeNumber).Should().BeGreaterThanOrEqualTo(100001);
        barcode.BarcodeImageBase64.Should().StartWith("data:image/png;base64,");
        barcode.IsNewlyAssigned.Should().BeTrue();
    }

    [Fact]
    public async Task GenerateBarcode_SubsequentWithoutConfirmReplacement_ShouldReturnExistingBarcode()
    {
        var token = await AuthenticateAsync("admin", "Admin@123456");
        var productId = await CreateProductAsync(token);

        // 1. Initial generation
        var req1 = CreateAuthorizedRequest(HttpMethod.Post, $"/api/v1/products/{productId}/barcode", token, new GenerateBarcodeRequest());
        var res1 = await _client.SendAsync(req1);
        var firstBarcode = await res1.Content.ReadFromJsonAsync<BarcodeDto>();

        // 2. Subsequent call without confirmation
        var req2 = CreateAuthorizedRequest(HttpMethod.Post, $"/api/v1/products/{productId}/barcode", token, new GenerateBarcodeRequest(ConfirmReplacement: false));
        var res2 = await _client.SendAsync(req2);

        res2.StatusCode.Should().Be(HttpStatusCode.OK);
        var secondBarcode = await res2.Content.ReadFromJsonAsync<BarcodeDto>();
        secondBarcode.Should().NotBeNull();
        secondBarcode!.BarcodeNumber.Should().Be(firstBarcode!.BarcodeNumber);
        secondBarcode.IsNewlyAssigned.Should().BeFalse();
    }

    [Fact]
    public async Task GenerateBarcode_WithConfirmReplacement_ShouldArchiveOldToHistorical_AndAssignNewCode()
    {
        var token = await AuthenticateAsync("admin", "Admin@123456");
        var productId = await CreateProductAsync(token);

        // 1. Initial barcode
        var req1 = CreateAuthorizedRequest(HttpMethod.Post, $"/api/v1/products/{productId}/barcode", token, new GenerateBarcodeRequest());
        var res1 = await _client.SendAsync(req1);
        var oldBarcode = (await res1.Content.ReadFromJsonAsync<BarcodeDto>())!;

        // 2. Explicit replacement confirmed
        var replaceReq = new GenerateBarcodeRequest(ConfirmReplacement: true, ReplacementReason: "Damaged label sticker");
        var req2 = CreateAuthorizedRequest(HttpMethod.Post, $"/api/v1/products/{productId}/barcode", token, replaceReq);
        var res2 = await _client.SendAsync(req2);

        res2.StatusCode.Should().Be(HttpStatusCode.OK);
        var newBarcode = (await res2.Content.ReadFromJsonAsync<BarcodeDto>())!;
        newBarcode.BarcodeNumber.Should().NotBe(oldBarcode.BarcodeNumber);
        newBarcode.IsNewlyAssigned.Should().BeTrue();

        // 3. Old barcode lookup should now indicate historical superseded code (400 Bad Request)
        var oldLookupReq = CreateAuthorizedRequest(HttpMethod.Get, $"/api/v1/barcodes/lookup/{oldBarcode.BarcodeNumber}", token);
        var oldLookupRes = await _client.SendAsync(oldLookupReq);
        oldLookupRes.StatusCode.Should().Be(HttpStatusCode.BadRequest);

        // 4. New barcode lookup succeeds with 200 OK
        var newLookupReq = CreateAuthorizedRequest(HttpMethod.Get, $"/api/v1/barcodes/lookup/{newBarcode.BarcodeNumber}", token);
        var newLookupRes = await _client.SendAsync(newLookupReq);
        newLookupRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var lookupDto = await newLookupRes.Content.ReadFromJsonAsync<BarcodeLookupDto>();
        lookupDto!.ProductId.Should().Be(productId);
        lookupDto.BarcodeNumber.Should().Be(newBarcode.BarcodeNumber);
    }

    [Fact]
    public async Task GetBarcodeLabel_ShouldReturnSellingPrice_AndExcludePurchasePrice()
    {
        var token = await AuthenticateAsync("admin", "Admin@123456");
        var productId = await CreateProductAsync(token, sellingPrice: 475.50m);

        // Generate barcode first
        var genReq = CreateAuthorizedRequest(HttpMethod.Post, $"/api/v1/products/{productId}/barcode", token, new GenerateBarcodeRequest());
        await _client.SendAsync(genReq);

        // Fetch label
        var labelReq = CreateAuthorizedRequest(HttpMethod.Get, $"/api/v1/products/{productId}/barcode/label", token);
        var labelRes = await _client.SendAsync(labelReq);

        labelRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var label = await labelRes.Content.ReadFromJsonAsync<BarcodeLabelDto>();
        label.Should().NotBeNull();
        label!.ProductName.Should().NotBeNullOrWhiteSpace();
        // Decision 01: Strictly selling price displayed on barcode label
        label.SellingPrice.Should().Be(475.50m);
        label.BarcodeNumber.Should().NotBeNullOrWhiteSpace();
        label.BarcodeImageBase64.Should().StartWith("data:image/png;base64,");
    }

    [Fact]
    public async Task LookupBarcode_WithNonExistentCode_ShouldReturn_404NotFound()
    {
        var token = await AuthenticateAsync("admin", "Admin@123456");
        var req = CreateAuthorizedRequest(HttpMethod.Get, "/api/v1/barcodes/lookup/999999999999", token);
        var res = await _client.SendAsync(req);

        res.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    private async Task<int> CreateProductAsync(string token, decimal sellingPrice = 250m)
    {
        var catId = await CreateCategoryAsync(token);
        var supId = await CreateSupplierAsync(token);
        var name = $"Product_{Guid.NewGuid():N}"[..20];

        var cmd = new CreateProductCommand(name, catId, supId, 100m, sellingPrice);
        var req = CreateAuthorizedRequest(HttpMethod.Post, "/api/v1/products", token, cmd);
        var res = await _client.SendAsync(req);
        var payload = await res.Content.ReadFromJsonAsync<ProductDto>();
        return payload!.Id;
    }

    private async Task<int> CreateCategoryAsync(string token)
    {
        var name = $"Cat_{Guid.NewGuid():N}"[..18];
        var cmd = new CreateCategoryCommand(name);
        var req = CreateAuthorizedRequest(HttpMethod.Post, "/api/v1/categories", token, cmd);
        var res = await _client.SendAsync(req);
        var payload = await res.Content.ReadFromJsonAsync<CategoryDto>();
        return payload!.Id;
    }

    private async Task<int> CreateSupplierAsync(string token)
    {
        var name = $"Sup_{Guid.NewGuid():N}"[..18];
        var cmd = new CreateSupplierCommand(name);
        var req = CreateAuthorizedRequest(HttpMethod.Post, "/api/v1/suppliers", token, cmd);
        var res = await _client.SendAsync(req);
        var payload = await res.Content.ReadFromJsonAsync<SupplierDto>();
        return payload!.Id;
    }

    private static HttpRequestMessage CreateAuthorizedRequest(HttpMethod method, string uri, string token, object? content = null)
    {
        var request = new HttpRequestMessage(method, uri);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        if (content != null)
        {
            request.Content = JsonContent.Create(content);
        }
        return request;
    }

    private async Task<string> AuthenticateAsync(string username, string password)
    {
        var response = await _client.PostAsJsonAsync("/api/v1/auth/login", new LoginCommand(username, password));
        response.EnsureSuccessStatusCode();
        var payload = await response.Content.ReadFromJsonAsync<LoginResponseDto>();
        return payload!.Token;
    }
}
