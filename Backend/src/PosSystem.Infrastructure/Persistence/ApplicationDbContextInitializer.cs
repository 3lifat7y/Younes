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
    private readonly IConfiguration _configuration;
    private readonly IHostEnvironment _environment;
    private readonly ILogger<ApplicationDbContextInitializer> _logger;

    public ApplicationDbContextInitializer(
        ApplicationDbContext context,
        IPasswordHasher passwordHasher,
        IConfiguration configuration,
        IHostEnvironment environment,
        ILogger<ApplicationDbContextInitializer> logger)
    {
        _context = context;
        _passwordHasher = passwordHasher;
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
        bool hasChanges = false;

        // 1. Provision Shared System PIN in SystemAuthSettings
        if (!await _context.SystemAuthSettings.IgnoreQueryFilters().AnyAsync())
        {
            var configuredPin = _configuration["SYSTEM_PIN"]
                ?? _configuration["DEFAULT_SYSTEM_PIN"]
                ?? _configuration["Security:SystemPin"]
                ?? (_environment.IsProduction() ? null : "123456");

            if (!string.IsNullOrWhiteSpace(configuredPin))
            {
                var authSetting = new SystemAuthSetting(_passwordHasher.HashPassword(configuredPin.Trim()));
                await _context.SystemAuthSettings.AddAsync(authSetting);
                hasChanges = true;
                _logger.LogInformation("Shared System PIN successfully provisioned.");
            }
            else
            {
                _logger.LogWarning(
                    "Production startup: No shared System PIN configured via 'SYSTEM_PIN' or 'DEFAULT_SYSTEM_PIN'. PIN authentication must be provisioned before POS access.");
            }
        }

        // 2. Provision System User Account in AppUsers (for audit trail referential integrity)
        if (!await _context.AppUsers.IgnoreQueryFilters().AnyAsync())
        {
            var adminUsername = _configuration["AdminProvisioning:Username"]
                ?? _configuration["SEED_ADMIN_USERNAME"]
                ?? "admin";
            var adminPassword = _configuration["AdminProvisioning:Password"]
                ?? _configuration["SEED_ADMIN_PASSWORD"]
                ?? "Admin@123456";

            var admin = new AppUser(
                username: adminUsername.Trim(),
                passwordHash: _passwordHasher.HashPassword(adminPassword),
                role: Roles.Admin);

            await _context.AppUsers.AddAsync(admin);
            hasChanges = true;
            _logger.LogInformation("Default system administrator account provisioned.");
        }

        if (hasChanges)
        {
            await _context.SaveChangesAsync();
        }
    }
}
