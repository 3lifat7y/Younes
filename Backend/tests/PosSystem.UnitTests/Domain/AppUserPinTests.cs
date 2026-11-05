using FluentAssertions;
using PosSystem.Domain.Constants;
using PosSystem.Domain.Entities;
using PosSystem.Domain.Exceptions;
using Xunit;

namespace PosSystem.UnitTests.Domain;

public class AppUserPinTests
{
    [Fact]
    public void SetPin_WithValidHash_ShouldSetPinAndResetLockout()
    {
        var user = new AppUser("cashier_test", "hashed_pass", Roles.Cashier);
        user.RecordFailedPinAttempt(5, TimeSpan.FromMinutes(15), DateTime.UtcNow);
        user.FailedPinAttempts.Should().Be(1);

        user.SetPin("new_hashed_pin");

        user.PinHash.Should().Be("new_hashed_pin");
        user.FailedPinAttempts.Should().Be(0);
        user.PinLockoutEndUtc.Should().BeNull();
    }

    [Fact]
    public void SetPin_WithEmptyHash_ShouldThrowBusinessRuleValidationException()
    {
        var user = new AppUser("cashier_test", "hashed_pass", Roles.Cashier);

        var act = () => user.SetPin("");

        act.Should().Throw<BusinessRuleValidationException>()
            .WithMessage("*PIN hash cannot be empty*");
    }

    [Fact]
    public void RecordFailedPinAttempt_BeforeMaxAttempts_ShouldNotLockout()
    {
        var user = new AppUser("cashier_test", "hashed_pass", Roles.Cashier);
        var now = DateTime.UtcNow;

        user.RecordFailedPinAttempt(5, TimeSpan.FromMinutes(15), now);

        user.FailedPinAttempts.Should().Be(1);
        user.IsPinLockedOut(now).Should().BeFalse();
        user.PinLockoutEndUtc.Should().BeNull();
    }

    [Fact]
    public void RecordFailedPinAttempt_ReachingMaxAttempts_ShouldLockoutUser()
    {
        var user = new AppUser("cashier_test", "hashed_pass", Roles.Cashier);
        var now = DateTime.UtcNow;

        for (int i = 0; i < 5; i++)
        {
            user.RecordFailedPinAttempt(5, TimeSpan.FromMinutes(15), now);
        }

        user.FailedPinAttempts.Should().Be(5);
        user.IsPinLockedOut(now).Should().BeTrue();
        user.PinLockoutEndUtc.Should().Be(now.AddMinutes(15));
    }

    [Fact]
    public void IsPinLockedOut_AfterLockoutExpires_ShouldReturnFalse()
    {
        var user = new AppUser("cashier_test", "hashed_pass", Roles.Cashier);
        var now = DateTime.UtcNow;

        for (int i = 0; i < 5; i++)
        {
            user.RecordFailedPinAttempt(5, TimeSpan.FromMinutes(15), now);
        }

        // 16 minutes later
        var future = now.AddMinutes(16);
        user.IsPinLockedOut(future).Should().BeFalse();
    }

    [Fact]
    public void ResetPinLockout_ShouldClearAttemptsAndLockoutTimestamp()
    {
        var user = new AppUser("cashier_test", "hashed_pass", Roles.Cashier);
        var now = DateTime.UtcNow;

        for (int i = 0; i < 5; i++)
        {
            user.RecordFailedPinAttempt(5, TimeSpan.FromMinutes(15), now);
        }

        user.ResetPinLockout();

        user.FailedPinAttempts.Should().Be(0);
        user.PinLockoutEndUtc.Should().BeNull();
        user.IsPinLockedOut(now).Should().BeFalse();
    }
}
