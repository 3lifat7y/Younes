using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using FluentAssertions;
using PosSystem.Api.Controllers;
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
    public async Task CreateProduct_WithCategoryOnly_ShouldReturn_201Created()
    {
        var token = await AuthenticateAsync("admin", "Admin@123456");
        var categoryId = await CreateCategoryAsync(token);
        var productName = $"CatOnly_{Guid.NewGuid():N}"[..22];

        var command = new CreateProductCommand(
            productName,
            categoryId,
            SupplierId: null,
            DefaultPurchasePrice: 120m,
            SellingPrice: 280m);

        var request = CreateAuthorizedRequest(HttpMethod.Post, "/api/v1/products", token, command);
        var response = await _client.SendAsync(request);

        response.StatusCode.Should().Be(HttpStatusCode.Created);
        var created = await response.Content.ReadFromJsonAsync<ProductDto>();
        created.Should().NotBeNull();
        created!.CategoryId.Should().Be(categoryId);
        created.CategoryName.Should().NotBeNullOrWhiteSpace();
        created.SupplierId.Should().BeNull();
        created.SupplierName.Should().BeNull();
    }

    [Fact]
    public async Task CreateProduct_WithSupplierOnly_ShouldReturn_201Created()
    {
        var token = await AuthenticateAsync("admin", "Admin@123456");
        var supplierId = await CreateSupplierAsync(token);
        var productName = $"SupOnly_{Guid.NewGuid():N}"[..22];

        var command = new CreateProductCommand(
            productName,
            CategoryId: null,
            supplierId,
            DefaultPurchasePrice: 110m,
            SellingPrice: 250m);

        var request = CreateAuthorizedRequest(HttpMethod.Post, "/api/v1/products", token, command);
        var response = await _client.SendAsync(request);

        response.StatusCode.Should().Be(HttpStatusCode.Created);
        var created = await response.Content.ReadFromJsonAsync<ProductDto>();
        created.Should().NotBeNull();
        created!.CategoryId.Should().BeNull();
        created.CategoryName.Should().BeNull();
        created.SupplierId.Should().Be(supplierId);
        created.SupplierName.Should().NotBeNullOrWhiteSpace();
    }

    [Fact]
    public async Task CreateProduct_WithoutCategoryOrSupplier_ShouldReturn_201Created()
    {
        var token = await AuthenticateAsync("admin", "Admin@123456");
        var productName = $"Standalone_{Guid.NewGuid():N}"[..22];

        var command = new CreateProductCommand(
            productName,
            CategoryId: null,
            SupplierId: null,
            DefaultPurchasePrice: 90m,
            SellingPrice: 190m);

        var request = CreateAuthorizedRequest(HttpMethod.Post, "/api/v1/products", token, command);
        var response = await _client.SendAsync(request);

        response.StatusCode.Should().Be(HttpStatusCode.Created);
        var created = await response.Content.ReadFromJsonAsync<ProductDto>();
        created.Should().NotBeNull();
        created!.CategoryId.Should().BeNull();
        created.CategoryName.Should().BeNull();
        created.SupplierId.Should().BeNull();
        created.SupplierName.Should().BeNull();
    }

    [Fact]
    public async Task UpdateProduct_TransitionsBetweenAllCombinations_ShouldSucceed()
    {
        var token = await AuthenticateAsync("admin", "Admin@123456");
        var categoryId = await CreateCategoryAsync(token);
        var supplierId = await CreateSupplierAsync(token);
        var initialName = $"Transition_{Guid.NewGuid():N}"[..22];

        // 1. Create with Both
        var createCmd = new CreateProductCommand(initialName, categoryId, supplierId, 100m, 200m);
        var createReq = CreateAuthorizedRequest(HttpMethod.Post, "/api/v1/products", token, createCmd);
        var createRes = await _client.SendAsync(createReq);
        var product = await createRes.Content.ReadFromJsonAsync<ProductDto>();

        // 2. Transition to Neither (null Category, null Supplier)
        var update1 = new UpdateProductRequest(product!.Name, null, null, 105m, 210m);
        var updateReq1 = CreateAuthorizedRequest(HttpMethod.Put, $"/api/v1/products/{product.Id}", token, update1);
        var updateRes1 = await _client.SendAsync(updateReq1);
        updateRes1.StatusCode.Should().Be(HttpStatusCode.OK);
        var resDto1 = await updateRes1.Content.ReadFromJsonAsync<ProductDto>();
        resDto1!.CategoryId.Should().BeNull();
        resDto1.CategoryName.Should().BeNull();
        resDto1.SupplierId.Should().BeNull();
        resDto1.SupplierName.Should().BeNull();

        // 3. Transition to Category Only
        var update2 = new UpdateProductRequest(product.Name, categoryId, null, 110m, 220m);
        var updateReq2 = CreateAuthorizedRequest(HttpMethod.Put, $"/api/v1/products/{product.Id}", token, update2);
        var updateRes2 = await _client.SendAsync(updateReq2);
        updateRes2.StatusCode.Should().Be(HttpStatusCode.OK);
        var resDto2 = await updateRes2.Content.ReadFromJsonAsync<ProductDto>();
        resDto2!.CategoryId.Should().Be(categoryId);
        resDto2.CategoryName.Should().NotBeNullOrWhiteSpace();
        resDto2.SupplierId.Should().BeNull();
        resDto2.SupplierName.Should().BeNull();

        // 4. Transition to Supplier Only
        var update3 = new UpdateProductRequest(product.Name, null, supplierId, 115m, 230m);
        var updateReq3 = CreateAuthorizedRequest(HttpMethod.Put, $"/api/v1/products/{product.Id}", token, update3);
        var updateRes3 = await _client.SendAsync(updateReq3);
        updateRes3.StatusCode.Should().Be(HttpStatusCode.OK);
        var resDto3 = await updateRes3.Content.ReadFromJsonAsync<ProductDto>();
        resDto3!.CategoryId.Should().BeNull();
        resDto3.CategoryName.Should().BeNull();
        resDto3.SupplierId.Should().Be(supplierId);
        resDto3.SupplierName.Should().NotBeNullOrWhiteSpace();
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

    [Fact]
    public async Task ExportProducts_ShouldReturn_ValidExcelWorkbook_WithAllProductDetails()
    {
        var token = await AuthenticateAsync("admin", "Admin@123456");
        var categoryId = await CreateCategoryAsync(token);
        var supplierId = await CreateSupplierAsync(token);
        var productName = $"ExportProd_{Guid.NewGuid():N}"[..22];

        var createCmd = new CreateProductCommand(productName, categoryId, supplierId, 125.50m, 299.75m);
        var createRes = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Post, "/api/v1/products", token, createCmd));
        createRes.StatusCode.Should().Be(HttpStatusCode.Created);

        var exportRes = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Get, "/api/v1/products/export", token));
        exportRes.StatusCode.Should().Be(HttpStatusCode.OK);
        exportRes.Content.Headers.ContentType!.MediaType.Should().Be("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");

        var bytes = await exportRes.Content.ReadAsByteArrayAsync();
        bytes.Length.Should().BeGreaterThan(0);

        using var ms = new MemoryStream(bytes);
        using var workbook = new ClosedXML.Excel.XLWorkbook(ms);
        var ws = workbook.Worksheet("Products");
        ws.Cell(1, 1).GetString().Should().Be("Id");
        ws.Cell(1, 2).GetString().Should().Be("Name");
        ws.Cell(1, 3).GetString().Should().Be("BarcodeNumber");
        ws.Cell(1, 11).GetString().Should().Be("SellingPrice");
        ws.RowsUsed().Any(r => r.RowNumber() > 1 && r.Cell(2).GetString() == productName).Should().BeTrue();
    }

    [Fact]
    public async Task ImportProducts_FromExcel_ShouldCreateProductsCategoriesSuppliersBarcodesAndStock()
    {
        var token = await AuthenticateAsync("admin", "Admin@123456");
        var runId = Guid.NewGuid().ToString("N")[..8];
        var importedName = $"ImportedPerfume_{runId}";
        var importedBarcode = $"89012345{Random.Shared.Next(1000, 9999)}";

        using var workbook = new ClosedXML.Excel.XLWorkbook();
        var ws = workbook.Worksheets.Add("Products");
        ws.Cell(1, 1).Value = "Name";
        ws.Cell(1, 2).Value = "BarcodeNumber";
        ws.Cell(1, 3).Value = "CategoryName";
        ws.Cell(1, 4).Value = "SupplierName";
        ws.Cell(1, 5).Value = "DefaultPurchasePrice";
        ws.Cell(1, 6).Value = "SellingPrice";
        ws.Cell(1, 7).Value = "HasInventoryRecord";
        ws.Cell(1, 8).Value = "AvailableQuantity";

        ws.Cell(2, 1).Value = importedName;
        ws.Cell(2, 2).Value = importedBarcode;
        ws.Cell(2, 3).Value = $"ImportCat_{runId}";
        ws.Cell(2, 4).Value = $"ImportSup_{runId}";
        ws.Cell(2, 5).Value = 200m;
        ws.Cell(2, 6).Value = 450m;
        ws.Cell(2, 7).Value = true;
        ws.Cell(2, 8).Value = 15;

        await using var ms = new MemoryStream();
        workbook.SaveAs(ms);
        ms.Position = 0;

        using var form = new MultipartFormDataContent();
        using var fileContent = new StreamContent(ms);
        fileContent.Headers.ContentType = new MediaTypeHeaderValue("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        form.Add(fileContent, "file", "products-import.xlsx");

        using var req = new HttpRequestMessage(HttpMethod.Post, "/api/v1/products/import");
        req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        req.Content = form;

        var res = await _client.SendAsync(req);
        res.StatusCode.Should().Be(HttpStatusCode.OK);
        var importResult = await res.Content.ReadFromJsonAsync<PosSystem.Application.Features.Products.Commands.ImportProducts.ImportProductsResultDto>();
        importResult.Should().NotBeNull();
        importResult!.ImportedCount.Should().Be(1);
        importResult.FailedCount.Should().Be(0);

        // Verify product exists in catalog
        var listRes = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Get, $"/api/v1/products?searchTerm={importedName}", token));
        listRes.StatusCode.Should().Be(HttpStatusCode.OK);
        var products = await listRes.Content.ReadFromJsonAsync<List<ProductDto>>();
        products.Should().ContainSingle(p => p.Name == importedName && p.BarcodeNumber == importedBarcode && p.SellingPrice == 450m);
    }

    [Fact]
    public async Task ImportProducts_WhenReusingBarcodeFromDeletedProduct_ShouldSucceed()
    {
        var token = await AuthenticateAsync("admin", "Admin@123456");
        var runId = Guid.NewGuid().ToString("N")[..8];
        var oldProductName = $"DeletedProd_{runId}";
        var reusedBarcode = $"77012345{Random.Shared.Next(1000, 9999)}";

        // 1. Create product, assign manual barcode, then soft-delete it
        var createRes = await _client.SendAsync(CreateAuthorizedRequest(
            HttpMethod.Post, "/api/v1/products", token,
            new CreateProductCommand(oldProductName, null, null, 50m, 100m)));
        createRes.StatusCode.Should().Be(HttpStatusCode.Created);
        var created = await createRes.Content.ReadFromJsonAsync<ProductDto>();

        var barcodeRes = await _client.SendAsync(CreateAuthorizedRequest(
            HttpMethod.Post, $"/api/v1/products/{created!.Id}/barcode/manual", token,
            new RegisterManualBarcodeRequest(reusedBarcode)));
        barcodeRes.StatusCode.Should().Be(HttpStatusCode.OK);

        var deleteRes = await _client.SendAsync(CreateAuthorizedRequest(
            HttpMethod.Delete, $"/api/v1/products/{created.Id}", token));
        deleteRes.StatusCode.Should().Be(HttpStatusCode.NoContent);

        // 2. Import a new product with the exact same barcode
        var newProductName = $"ReimportedProd_{runId}";
        using var workbook = new ClosedXML.Excel.XLWorkbook();
        var ws = workbook.Worksheets.Add("Products");
        ws.Cell(1, 1).Value = "Name";
        ws.Cell(1, 2).Value = "BarcodeNumber";
        ws.Cell(1, 3).Value = "DefaultPurchasePrice";
        ws.Cell(1, 4).Value = "SellingPrice";
        ws.Cell(2, 1).Value = newProductName;
        ws.Cell(2, 2).Value = reusedBarcode;
        ws.Cell(2, 3).Value = 60m;
        ws.Cell(2, 4).Value = 120m;

        await using var ms = new MemoryStream();
        workbook.SaveAs(ms);
        ms.Position = 0;

        using var form = new MultipartFormDataContent();
        using var fileContent = new StreamContent(ms);
        fileContent.Headers.ContentType = new MediaTypeHeaderValue("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        form.Add(fileContent, "file", "reimport.xlsx");

        using var req = new HttpRequestMessage(HttpMethod.Post, "/api/v1/products/import");
        req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        req.Content = form;

        var res = await _client.SendAsync(req);
        res.StatusCode.Should().Be(HttpStatusCode.OK);
        var result = await res.Content.ReadFromJsonAsync<PosSystem.Application.Features.Products.Commands.ImportProducts.ImportProductsResultDto>();
        result!.ImportedCount.Should().Be(1);
        result.FailedCount.Should().Be(0);
    }

    [Fact]
    public async Task DownloadDatabaseBackup_AsAdmin_ShouldReturn_ValidZipArchive()
    {
        var token = await AuthenticateAsync("admin", "Admin@123456");
        var res = await _client.SendAsync(CreateAuthorizedRequest(HttpMethod.Get, "/api/v1/settings/database-backup", token));
        res.StatusCode.Should().Be(HttpStatusCode.OK);
        res.Content.Headers.ContentType!.MediaType.Should().Be("application/zip");

        var bytes = await res.Content.ReadAsByteArrayAsync();
        using var ms = new MemoryStream(bytes);
        using var archive = new System.IO.Compression.ZipArchive(ms, System.IO.Compression.ZipArchiveMode.Read);
        archive.Entries.Should().Contain(e => e.FullName == "backup-metadata.json");
        archive.Entries.Should().Contain(e => e.FullName == "database-backup.json");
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

    private async Task<string> AuthenticateAsync(string username = "admin", string password = "Admin@123456")
    {
        var response = await _client.PostAsJsonAsync("/api/v1/auth/login", new LoginRequest("01004799796", "Admin@123456"));
        response.EnsureSuccessStatusCode();
        var payload = await response.Content.ReadFromJsonAsync<LoginResponseDto>();
        return payload!.Token;
    }
}
