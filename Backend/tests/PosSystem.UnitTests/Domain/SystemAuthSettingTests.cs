using FluentAssertions;
using PosSystem.Domain.Constants;
using PosSystem.Domain.Entities;
using PosSystem.Domain.Exceptions;
using Xunit;

namespace PosSystem.UnitTests.Domain;

public class SystemAuthSettingTests
{
    [Fact]
    public void SetPinHash_WithValidHash_ShouldSetHashAndTimestamp()
    {
        var auth = new SystemAuthSetting("initial_hash");
        auth.Id.Should().Be(SystemAuthSetting.SingletonId);
        auth.PinHash.Should().Be("initial_hash");

        var newTime = DateTime.UtcNow.AddMinutes(5);
        auth.SetPinHash("updated_hash", newTime);

        auth.PinHash.Should().Be("updated_hash");
        auth.PinLastChangedAtUtc.Should().Be(newTime);
    }

    [Theory]
    [InlineData("")]
    [InlineData(" ")]
    [InlineData(null)]
    public void SetPinHash_WithInvalidHash_ShouldThrowBusinessRuleValidationException(string? invalidHash)
    {
        var act = () => new SystemAuthSetting(invalidHash!);

        act.Should().Throw<BusinessRuleValidationException>()
            .WithMessage("*System PIN hash cannot be empty*");
    }

    [Fact]
    public void AppUser_WithAdminRole_ShouldSucceed()
    {
        var user = new AppUser("admin_test", "hashed_pass", Roles.Admin);
        user.Role.Should().Be(Roles.Admin);
        user.IsActive.Should().BeTrue();
    }

    [Fact]
    public void AppUser_WithUnsupportedRole_ShouldThrowBusinessRuleValidationException()
    {
        var act = () => new AppUser("cashier_test", "hashed_pass", "Cashier");

        act.Should().Throw<BusinessRuleValidationException>()
            .WithMessage("*Role 'Cashier' is not supported*");
    }
}
