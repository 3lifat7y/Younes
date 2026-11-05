using FluentAssertions;
using PosSystem.Application.Features.Auth.Commands.ChangePassword;

namespace PosSystem.UnitTests.Validators;

public class ChangePasswordCommandValidatorTests
{
    private readonly ChangePasswordCommandValidator _validator = new();

    [Fact]
    public async Task Validation_WhenPasswordMeetsAllCriteria_ShouldPass()
    {
        var command = new ChangePasswordCommand("CurrentPass@1", "NewStrongPass@2");
        var result = await _validator.ValidateAsync(command);

        result.IsValid.Should().BeTrue();
    }

    [Theory]
    [InlineData("short1A")] // < 8 characters
    [InlineData("alllowercase1")] // No uppercase
    [InlineData("ALLUPPERCASENO_DIGIT")] // No digit
    [InlineData("NoDigitAtAllInThisPassword")] // No digit
    public async Task Validation_WhenPasswordViolatesCriteria_ShouldFail(string newPassword)
    {
        var command = new ChangePasswordCommand("CurrentPass@1", newPassword);
        var result = await _validator.ValidateAsync(command);

        result.IsValid.Should().BeFalse();
    }

    [Fact]
    public async Task Validation_WhenNewPasswordMatchesCurrent_ShouldFail()
    {
        var command = new ChangePasswordCommand("IdenticalPass@1", "IdenticalPass@1");
        var result = await _validator.ValidateAsync(command);

        result.IsValid.Should().BeFalse();
        result.Errors.Should().Contain(e => e.PropertyName == "NewPassword");
    }
}
