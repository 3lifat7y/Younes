using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using PosSystem.Application.Common.Interfaces;
using PosSystem.Domain.Constants;
using PosSystem.Domain.Entities;

namespace PosSystem.Infrastructure.Persistence;

public class ApplicationDbContextInitializer
{
    private readonly ApplicationDbContext _context;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IPinSecurityService _pinSecurityService;
    private readonly IConfiguration _configuration;
    private readonly IHostEnvironment _environment;
    private readonly ILogger<ApplicationDbContextInitializer> _logger;

    public ApplicationDbContextInitializer(
        ApplicationDbContext context,
        IPasswordHasher passwordHasher,
        IPinSecurityService pinSecurityService,
        IConfiguration configuration,
        IHostEnvironment environment,
        ILogger<ApplicationDbContextInitializer> logger)
    {
        _context = context;
        _passwordHasher = passwordHasher;
        _pinSecurityService = pinSecurityService;
        _configuration = configuration;
        _environment = environment;
        _logger = logger;
    }

    public async Task InitializeAsync()
    {
        try
        {
            if (_context.Database.IsSqlServer())
            {
                var shouldMigrate = _configuration.GetValue<bool?>(
                    "Database:ApplyMigrationsOnStartup") ?? _environment.IsDevelopment();

                if (shouldMigrate)
                {
                    _logger.LogInformation("Applying database migrations on startup...");
                    await _context.Database.MigrateAsync();
                    _logger.LogInformation("Database migrations applied successfully.");
                }
                else
                {
                    _logger.LogInformation(
                        "Database migration on startup is skipped in {Environment}. Migrations should be executed via deployment pipeline.",
                        _environment.EnvironmentName);
                }
            }
            else
            {
                await _context.Database.EnsureCreatedAsync();
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "An error occurred while initializing the database.");
            throw;
        }
    }

    public async Task SeedAsync()
    {
        try
        {
            await TrySeedAsync();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "An error occurred while seeding the database.");
            throw;
        }
    }

    private async Task TrySeedAsync()
    {
        if (await _context.AppUsers.IgnoreQueryFilters().AnyAsync())
        {
            // If development cashier exists without a PinLookupHash (from an earlier schema version), backfill it
            if (!_environment.IsProduction())
            {
                var devCashier = await _context.AppUsers
                    .FirstOrDefaultAsync(u => u.Username == "cashier1" && u.PinLookupHash == null && u.PinHash != null);
                if (devCashier != null)
                {
                    devCashier.SetPin(devCashier.PinHash!, _pinSecurityService.ComputePinLookupHash("123456"));
                    await _context.SaveChangesAsync();
                }
            }
            return;
        }

        if (_environment.IsProduction())
        {
            // Secure Production First-Admin Provisioning
            var adminUsername = _configuration["AdminProvisioning:Username"]
                ?? _configuration["SEED_ADMIN_USERNAME"];
            var adminPassword = _configuration["AdminProvisioning:Password"]
                ?? _configuration["SEED_ADMIN_PASSWORD"];

            if (!string.IsNullOrWhiteSpace(adminUsername) && !string.IsNullOrWhiteSpace(adminPassword))
            {
                var admin = new AppUser(
                    username: adminUsername.Trim(),
                    passwordHash: _passwordHasher.HashPassword(adminPassword),
                    role: Roles.Admin);

                await _context.AppUsers.AddAsync(admin);
                await _context.SaveChangesAsync();
                _logger.LogInformation("Initial administrator account successfully provisioned from secure configuration.");
            }
            else
            {
                _logger.LogWarning(
                    "Production startup: No user accounts exist in the database and no initial admin credentials were configured in 'AdminProvisioning' or 'SEED_ADMIN_USERNAME'. Account creation must occur via secure administrative CLI or configuration.");
            }
        }
        else
        {
            // Development and Testing Default Account Seeding
            _logger.LogInformation("Seeding development Administrator and Cashier accounts...");

            var admin = new AppUser(
                username: "admin",
                passwordHash: _passwordHasher.HashPassword("Admin@123456"),
                role: Roles.Admin);

            var cashier = new AppUser(
                username: "cashier1",
                passwordHash: _passwordHasher.HashPassword("Cashier@123456"),
                role: Roles.Cashier);

            // Seed default development Cashier PIN "123456"
            cashier.SetPin(_passwordHasher.HashPassword("123456"), _pinSecurityService.ComputePinLookupHash("123456"));

            await _context.AppUsers.AddRangeAsync(admin, cashier);
            await _context.SaveChangesAsync();

            _logger.LogInformation("Development accounts seeded successfully.");
        }
    }
}
