using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.IdentityModel.Tokens;
using PosSystem.Application.Common.Interfaces;
using PosSystem.Domain.Constants;
using PosSystem.Infrastructure.Persistence;
using PosSystem.Infrastructure.Persistence.Interceptors;
using PosSystem.Infrastructure.Services;

namespace PosSystem.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructureServices(
        this IServiceCollection services,
        IConfiguration configuration,
        IHostEnvironment environment)
    {
        services.AddHttpContextAccessor();
        services.AddSingleton<IDateTimeProvider, DateTimeProvider>();
        services.AddSingleton<ITimeZoneService, TimeZoneService>();
        services.AddScoped<ICurrentUserService, CurrentUserService>();

        services.AddSingleton<IPasswordHasher, PasswordHasher>();
        services.AddScoped<IJwtTokenService, JwtTokenService>();
        services.AddSingleton<IBarcodeService, BarcodeService>();
        services.AddScoped<IBarcodeSequenceGenerator, BarcodeSequenceGenerator>();
        services.AddScoped<IInventoryService, InventoryService>();
        services.AddScoped<ISalesInvoiceNumberGenerator, SalesInvoiceNumberGenerator>();
        services.AddScoped<IReturnInvoiceNumberGenerator, ReturnInvoiceNumberGenerator>();

        // Interceptors
        services.AddScoped<AuditableEntitySaveChangesInterceptor>();

        // Database Configuration
        var dbProvider = configuration["DatabaseProvider"] ?? "SqlServer";
        var connectionString = configuration.GetConnectionString("DefaultConnection");

        services.AddDbContext<ApplicationDbContext>((sp, options) =>
        {
            if (dbProvider.Equals("InMemory", StringComparison.OrdinalIgnoreCase))
            {
                var dbName = configuration["DatabaseName"] ?? "PosSystemInMemoryDb";
                options.UseInMemoryDatabase(dbName);
                options.ConfigureWarnings(w => w.Ignore(Microsoft.EntityFrameworkCore.Diagnostics.InMemoryEventId.TransactionIgnoredWarning));
            }
            else
            {
                if (string.IsNullOrWhiteSpace(connectionString))
                {
                    throw new InvalidOperationException(
                        "Database connection string 'DefaultConnection' is missing or empty. " +
                        "In Production, supply it via the 'ConnectionStrings__DefaultConnection' environment variable.");
                }

                options.UseSqlServer(connectionString);
            }
        });

        services.AddScoped<IApplicationDbContext>(sp => sp.GetRequiredService<ApplicationDbContext>());
        services.AddScoped<ApplicationDbContextInitializer>();

        // JWT Bearer Authentication Configuration
        var secretKey = configuration["Jwt:SecretKey"];
        if (environment.IsProduction())
        {
            if (string.IsNullOrWhiteSpace(secretKey) || secretKey.Contains("DefaultDevSecretKey") || secretKey.Length < 32)
            {
                throw new InvalidOperationException(
                    "Insecure or missing JWT SecretKey detected in Production. A strong key (at least 32 characters) must be configured via 'Jwt__SecretKey'.");
            }
        }
        else
        {
            secretKey ??= "YounesPerfumesAndCosmeticsPOSDefaultDevSecretKey20261105!";
        }

        var issuer = configuration["Jwt:Issuer"] ?? "PosSystem.Api";
        var audience = configuration["Jwt:Audience"] ?? "PosSystem.Client";

        services.AddAuthentication(options =>
        {
            options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
            options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
        })
        .AddJwtBearer(options =>
        {
            options.RequireHttpsMetadata = false;
            options.SaveToken = true;
            options.TokenValidationParameters = new TokenValidationParameters
            {
                ValidateIssuer = true,
                ValidateAudience = true,
                ValidateLifetime = true,
                ValidateIssuerSigningKey = true,
                ValidIssuer = issuer,
                ValidAudience = audience,
                IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey)),
                ClockSkew = TimeSpan.Zero
            };
        });

        services.AddAuthorization(options =>
        {
            foreach (var section in Sections.All)
            {
                options.AddPolicy($"Section.{section}", policy =>
                    policy.RequireAssertion(context =>
                        context.User.IsInRole(Roles.Admin) ||
                        context.User.HasClaim(c => c.Type == "section" && c.Value == section)));
            }
        });

        return services;
    }
}
