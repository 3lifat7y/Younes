using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using PosSystem.Domain.Constants;
using PosSystem.Domain.Entities;

namespace PosSystem.Infrastructure.Persistence.Configurations;

public class AppUserConfiguration : IEntityTypeConfiguration<AppUser>
{
    public void Configure(EntityTypeBuilder<AppUser> builder)
    {
        builder.ToTable("AppUsers");

        builder.HasKey(u => u.Id);

        builder.Property(u => u.Username)
            .HasMaxLength(100)
            .IsRequired();

        builder.HasIndex(u => u.Username)
            .IsUnique();

        builder.Property(u => u.PasswordHash)
            .HasMaxLength(500)
            .IsRequired();

        builder.Property(u => u.Role)
            .HasMaxLength(50)
            .IsRequired()
            .HasDefaultValue(Roles.Cashier);

        builder.Property(u => u.IsActive)
            .IsRequired()
            .HasDefaultValue(true);

        builder.Property(u => u.PinHash)
            .HasMaxLength(500)
            .IsRequired(false);

        builder.Property(u => u.PinLookupHash)
            .HasMaxLength(128)
            .IsUnicode(false)
            .IsRequired(false);

        builder.HasIndex(u => u.PinLookupHash)
            .IsUnique()
            .HasFilter("[PinLookupHash] IS NOT NULL AND [IsDeleted] = 0 AND [IsActive] = 1")
            .HasDatabaseName("UX_AppUsers_PinLookupHash_Active");

        builder.Property(u => u.FailedPinAttempts)
            .IsRequired()
            .HasDefaultValue(0);

        builder.Property(u => u.PinLockoutEndUtc)
            .IsRequired(false);

        builder.Property(u => u.CreatedAtUtc)
            .IsRequired()
            .HasDefaultValueSql("GETUTCDATE()");

        builder.Property(u => u.LastModifiedAtUtc)
            .IsRequired(false);

        builder.Property(u => u.IsDeleted)
            .IsRequired()
            .HasDefaultValue(false);

        builder.Property(u => u.DeletedAtUtc)
            .IsRequired(false);

        // Global soft-delete query filter
        builder.HasQueryFilter(u => !u.IsDeleted);
    }
}
