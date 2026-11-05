using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using PosSystem.Application.Common.Interfaces;
using PosSystem.Domain.Constants;
using PosSystem.Domain.Entities;
using PosSystem.Infrastructure.Persistence;
using PosSystem.Infrastructure.Persistence.Interceptors;
using PosSystem.Infrastructure.Services;
using Xunit;

namespace PosSystem.SqlServerTests;

[CollectionDefinition("SqlServerCollection")]
public class SqlServerCollection : ICollectionFixture<SqlServerTestFixture>
{
}

public class SqlServerTestFixture : IAsyncLifetime
{
    private readonly string _databaseName = $"YounesPos_Test_{Guid.NewGuid():N}"[..22];
    private readonly PasswordHasher _passwordHasher = new();
    private readonly DateTimeProvider _dateTimeProvider = new();
    private readonly PinSecurityService _pinSecurityService = new(new Microsoft.Extensions.Configuration.ConfigurationBuilder().Build());

    public string ConnectionString =>
        $"Server=localhost;Database={_databaseName};Trusted_Connection=True;MultipleActiveResultSets=true;TrustServerCertificate=True";

    public int DefaultAdminId { get; private set; }
    public int DefaultCashierId { get; private set; }
    public int DefaultCategoryId { get; private set; }
    public int DefaultSupplierId { get; private set; }

    public async Task InitializeAsync()
    {
        await using var context = CreateContext();

        // 1. Run migrations against dedicated isolated SQL Server database
        await context.Database.MigrateAsync();

        // 2. Seed baseline users and taxonomy
        var admin = new AppUser("admin_sql", _passwordHasher.HashPassword("Admin@123456"), Roles.Admin);
        var cashier = new AppUser("cashier_sql", _passwordHasher.HashPassword("Cashier@123456"), Roles.Cashier);
        cashier.SetPin(_passwordHasher.HashPassword("123456"), _pinSecurityService.ComputePinLookupHash("123456"));

        context.AppUsers.AddRange(admin, cashier);

        var category = new Category("Perfumes");
        var supplier = new Supplier("French Perfumes Co.");
        context.Categories.Add(category);
        context.Suppliers.Add(supplier);

        await context.SaveChangesAsync();

        DefaultAdminId = admin.Id;
        DefaultCashierId = cashier.Id;
        DefaultCategoryId = category.Id;
        DefaultSupplierId = supplier.Id;
    }

    public async Task DisposeAsync()
    {
        try
        {
            // Sever all pooled connections and drop isolated test database
            await using var masterConn = new SqlConnection("Server=localhost;Database=master;Trusted_Connection=True;TrustServerCertificate=True");
            await masterConn.OpenAsync();
            using var cmd = masterConn.CreateCommand();
            cmd.CommandText = $"IF EXISTS (SELECT 1 FROM sys.databases WHERE name = '{_databaseName}') BEGIN ALTER DATABASE [{_databaseName}] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE [{_databaseName}]; END";
            await cmd.ExecuteNonQueryAsync();
        }
        catch
        {
            // Best effort teardown
        }
    }

    public ApplicationDbContext CreateContext(int? currentUserId = null)
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseSqlServer(ConnectionString)
            .Options;

        var mockCurrentUserService = new TestCurrentUserService(currentUserId ?? DefaultAdminId);
        var interceptor = new AuditableEntitySaveChangesInterceptor(mockCurrentUserService, _dateTimeProvider);

        return new ApplicationDbContext(options, interceptor);
    }

    public InventoryService CreateInventoryService(ApplicationDbContext context)
    {
        return new InventoryService(context);
    }

    public BarcodeSequenceGenerator CreateBarcodeSequenceGenerator(ApplicationDbContext context)
    {
        return new BarcodeSequenceGenerator(context);
    }
}

public class TestCurrentUserService : ICurrentUserService
{
    public int? UserId { get; }
    public string? Username => "test_user";
    public string? Role => Roles.Admin;
    public bool IsAuthenticated => true;

    public TestCurrentUserService(int? userId)
    {
        UserId = userId;
    }
}
