using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using FluentAssertions;
using PosSystem.Api.Controllers;
using PosSystem.Application.Features.Auth.Commands.Login;
using PosSystem.Application.Features.Auth.DTOs;
using PosSystem.Application.Features.Categories.Commands.CreateCategory;
using PosSystem.Application.Features.Categories.DTOs;
using PosSystem.Application.Features.Products.Commands.CreateProduct;
using PosSystem.Application.Features.Products.DTOs;
using PosSystem.Application.Features.Suppliers.Commands.CreateSupplier;
using PosSystem.Application.Features.Suppliers.DTOs;
using Xunit;

namespace PosSystem.IntegrationTests;

public class ProductsEndpointTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly HttpClient _client;

    public ProductsEndpointTests(CustomWebApplicationFactory factory)
    {
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task GetProducts_WithoutToken_ShouldReturn_401Unauthorized()
    {
        var response = await _client.GetAsync("/api/v1/products");
        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task CreateProduct_WithValidData_ShouldReturn_201Created_AndNotAutoAssignBarcode()
    {
        var token = await AuthenticateAsync("admin", "Admin@123456");

        var categoryId = await CreateCategoryAsync(token);
        var supplierId = await CreateSupplierAsync(token);
        var productName = $"Velvet_Oud_{Guid.NewGuid():N}"[..22];

        var command = new CreateProductCommand(
            productName,
            categoryId,
            supplierId,
            DefaultPurchasePrice: 150m,
            SellingPrice: 350m);

        var request = CreateAuthorizedRequest(HttpMethod.Post, "/api/v1/products", token, command);
        var response = await _client.SendAsync(request);

        response.StatusCode.Should().Be(HttpStatusCode.Created);
        var created = await response.Content.ReadFromJsonAsync<ProductDto>();
        created.Should().NotBeNull();
        created!.Id.Should().BeGreaterThan(0);
        created.Name.Should().Be(productName);
        created.DefaultPurchasePrice.Should().Be(150m);
        created.SellingPrice.Should().Be(350m);
        // Invariant: Product creation does NOT auto-generate barcode
        created.BarcodeNumber.Should().BeNull();
    }

    [Fact]
    public async Task CreateProduct_WithDuplicateName_ShouldReturn_409Conflict()
    {
        var token = await AuthenticateAsync("admin", "Admin@123456");
        var categoryId = await CreateCategoryAsync(token);
        var supplierId = await CreateSupplierAsync(token);
        var productName = $"UniqueProduct_{Guid.NewGuid():N}"[..22];

        var command = new CreateProductCommand(productName, categoryId, supplierId, 100m, 200m);

        // 1. First creation
        var req1 = CreateAuthorizedRequest(HttpMethod.Post, "/api/v1/products", token, command);
        var res1 = await _client.SendAsync(req1);
        res1.StatusCode.Should().Be(HttpStatusCode.Created);

        // 2. Duplicate creation
        var req2 = CreateAuthorizedRequest(HttpMethod.Post, "/api/v1/products", token, command);
        var res2 = await _client.SendAsync(req2);
        res2.StatusCode.Should().Be(HttpStatusCode.Conflict);
    }

    [Fact]
    public async Task CreateProduct_WithNonExistentCategory_ShouldReturn_404NotFound()
    {
        var token = await AuthenticateAsync("admin", "Admin@123456");
        var supplierId = await CreateSupplierAsync(token);

        var command = new CreateProductCommand("Valid Name", 999999, supplierId, 100m, 200m);
        var req = CreateAuthorizedRequest(HttpMethod.Post, "/api/v1/products", token, command);
        var res = await _client.SendAsync(req);

        res.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task UpdateProduct_WithValidData_ShouldUpdateAndReturn_200OK()
    {
        var token = await AuthenticateAsync("admin", "Admin@123456");
        var categoryId = await CreateCategoryAsync(token);
        var supplierId = await CreateSupplierAsync(token);
        var initialName = $"OrigProd_{Guid.NewGuid():N}"[..22];

        // Create
        var createCmd = new CreateProductCommand(initialName, categoryId, supplierId, 100m, 200m);
        var createReq = CreateAuthorizedRequest(HttpMethod.Post, "/api/v1/products", token, createCmd);
        var createRes = await _client.SendAsync(createReq);
        var created = await createRes.Content.ReadFromJsonAsync<ProductDto>();

        // Update
        var updatedName = $"UpdatedProd_{Guid.NewGuid():N}"[..22];
        var updateDto = new UpdateProductRequest(updatedName, categoryId, supplierId, 120m, 260m);
        var updateReq = CreateAuthorizedRequest(HttpMethod.Put, $"/api/v1/products/{created!.Id}", token, updateDto);
        var updateRes = await _client.SendAsync(updateReq);

        updateRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var updated = await updateRes.Content.ReadFromJsonAsync<ProductDto>();
        updated!.Name.Should().Be(updatedName);
        updated.DefaultPurchasePrice.Should().Be(120m);
        updated.SellingPrice.Should().Be(260m);
    }

    [Fact]
    public async Task DeleteProduct_ShouldSoftDelete_AndReturn_404OnSubsequentGet()
    {
        var token = await AuthenticateAsync("admin", "Admin@123456");
        var categoryId = await CreateCategoryAsync(token);
        var supplierId = await CreateSupplierAsync(token);
        var productName = $"ToDelete_{Guid.NewGuid():N}"[..22];

        // Create
        var createCmd = new CreateProductCommand(productName, categoryId, supplierId, 100m, 200m);
        var createReq = CreateAuthorizedRequest(HttpMethod.Post, "/api/v1/products", token, createCmd);
        var createRes = await _client.SendAsync(createReq);
        var created = await createRes.Content.ReadFromJsonAsync<ProductDto>();

        // Delete
        var deleteReq = CreateAuthorizedRequest(HttpMethod.Delete, $"/api/v1/products/{created!.Id}", token);
        var deleteRes = await _client.SendAsync(deleteReq);
        deleteRes.StatusCode.Should().Be(HttpStatusCode.NoContent);

        // GetById returns 404
        var getReq = CreateAuthorizedRequest(HttpMethod.Get, $"/api/v1/products/{created.Id}", token);
        var getRes = await _client.SendAsync(getReq);
        getRes.StatusCode.Should().Be(HttpStatusCode.NotFound);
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
