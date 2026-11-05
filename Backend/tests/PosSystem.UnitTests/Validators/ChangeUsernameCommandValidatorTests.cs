using FluentAssertions;
using PosSystem.Application.Features.Auth.Commands.ChangeUsername;

namespace PosSystem.UnitTests.Validators;

public class ChangeUsernameCommandValidatorTests
{
    private readonly ChangeUsernameCommandValidator _validator = new();

    [Theory]
    [InlineData("admin_user")]
    [InlineData("cashier.01")]
    [InlineData("younes2026")]
    public async Task Validation_WhenUsernameIsValid_ShouldPass(string username)
    {
        var command = new ChangeUsernameCommand(username);
        var result = await _validator.ValidateAsync(command);

        result.IsValid.Should().BeTrue();
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("ab")] // Too short (< 3)
    [InlineData("user@name")] // Invalid char @
    [InlineData("user#name")] // Invalid char #
    public async Task Validation_WhenUsernameIsInvalid_ShouldFail(string username)
    {
        var command = new ChangeUsernameCommand(username);
        var result = await _validator.ValidateAsync(command);

        result.IsValid.Should().BeFalse();
    }
}
