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

        // 2. Provision Initial Admin Account
        var initialAdminPhone = _configuration["ADMIN_PHONE_NUMBER"]
            ?? _configuration["ADMIN_INITIAL_PHONE"]
            ?? _configuration["AdminProvisioning:PhoneNumber"]
            ?? "01004799796";

        var adminPassword = _configuration["ADMIN_INITIAL_PASSWORD"]
            ?? _configuration["ADMIN_PASSWORD"]
            ?? _configuration["SEED_ADMIN_PASSWORD"]
            ?? (_environment.IsProduction() ? null : (_environment.IsEnvironment("Testing") ? "Admin@123456" : (_configuration["AdminProvisioning:Password"] ?? "123456")));

        var existingAdmin = await _context.AppUsers
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(u => u.PhoneNumber == initialAdminPhone || u.Role == Roles.Admin);

        if (existingAdmin != null)
        {
            // Ensure phone and name are populated if legacy user 1 was created prior to Phone/Name columns
            if (string.IsNullOrWhiteSpace(existingAdmin.PhoneNumber) || string.IsNullOrWhiteSpace(existingAdmin.FullName))
            {
                existingAdmin.UpdateProfile(
                    string.IsNullOrWhiteSpace(existingAdmin.FullName) ? "المدير العام" : existingAdmin.FullName,
                    string.IsNullOrWhiteSpace(existingAdmin.PhoneNumber) ? initialAdminPhone : existingAdmin.PhoneNumber);
                hasChanges = true;
                _logger.LogInformation("Administrator profile reconciled with phone {Phone}.", existingAdmin.PhoneNumber);
            }

            var resetPhone = _configuration.GetValue<bool?>("ADMIN_RESET_PHONE_ON_STARTUP")
                ?? _configuration.GetValue<bool?>("ADMIN_RESET_CREDENTIALS_ON_STARTUP")
                ?? false;

            if (resetPhone && !string.IsNullOrWhiteSpace(initialAdminPhone) && existingAdmin.PhoneNumber != initialAdminPhone)
            {
                existingAdmin.UpdateProfile(existingAdmin.FullName, initialAdminPhone);
                hasChanges = true;
                _logger.LogInformation("Administrator phone updated to {Phone} via reset flag.", initialAdminPhone);
            }

            var resetPassword = _configuration.GetValue<bool?>("ADMIN_RESET_PASSWORD_ON_STARTUP")
                ?? _configuration.GetValue<bool?>("AdminProvisioning:ResetOnStartup")
                ?? _configuration.GetValue<bool?>("ADMIN_RESET_CREDENTIALS_ON_STARTUP")
                ?? false;

            // In Development (or if reset flag is set), sync password if it does not match configured adminPassword
            if ((resetPassword || _environment.IsDevelopment()) && !string.IsNullOrWhiteSpace(adminPassword) && !_passwordHasher.VerifyPassword(existingAdmin.PasswordHash, adminPassword.Trim()))
            {
                existingAdmin.SetPasswordHash(_passwordHasher.HashPassword(adminPassword.Trim()));
                hasChanges = true;
                _logger.LogInformation("Administrator password synchronized to configured password.");
            }
            else
            {
                _logger.LogInformation("Admin account already provisioned. Skipping seed.");
            }
        }
        else
        {
            if (string.IsNullOrWhiteSpace(adminPassword))
            {
                if (_environment.IsProduction())
                {
                    _logger.LogCritical("Missing ADMIN_INITIAL_PASSWORD environment variable during production startup with no existing Admin.");
                    throw new InvalidOperationException("Missing ADMIN_INITIAL_PASSWORD in Production. Initial Admin provisioning cannot proceed.");
                }

                adminPassword = "123456";
            }

            var admin = new AppUser(
                username: "admin_" + initialAdminPhone,
                phoneNumber: initialAdminPhone,
                fullName: "المدير العام",
                passwordHash: _passwordHasher.HashPassword(adminPassword.Trim()),
                role: Roles.Admin);

            await _context.AppUsers.AddAsync(admin);
            hasChanges = true;
            _logger.LogInformation("Initial Admin Account ({Phone}) successfully provisioned.", initialAdminPhone);
        }

        if (hasChanges)
        {
            await _context.SaveChangesAsync();
        }
    }
}
