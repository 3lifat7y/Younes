using FluentAssertions;
using PosSystem.Application.Features.Auth.Commands.CashierPinLogin;
using PosSystem.Application.Features.Auth.Commands.ChangeCashierPin;
using Xunit;

namespace PosSystem.UnitTests.Validators;

public class CashierPinValidatorTests
{
    private readonly CashierPinLoginCommandValidator _loginValidator = new();
    private readonly ChangeCashierPinCommandValidator _changeValidator = new();

    [Theory]
    [InlineData("123456")]     // 6 digits
    [InlineData("1234567")]    // 7 digits
    [InlineData("12345678")]   // 8 digits
    public void LoginValidator_WithValidNumericPin_ShouldPass(string validPin)
    {
        var result = _loginValidator.Validate(new CashierPinLoginCommand(validPin));
        result.IsValid.Should().BeTrue();
    }

    [Theory]
    [InlineData("")]            // Empty
    [InlineData(" ")]           // Whitespace
    [InlineData("12345")]       // 5 digits (too short)
    [InlineData("123456789")]   // 9 digits (too long)
    [InlineData("abcdef")]      // Alphabetic
    [InlineData("12345a")]      // Alphanumeric
    [InlineData("123 456")]     // Contains spaces
    [InlineData("123#56")]      // Special characters
    public void LoginValidator_WithInvalidPin_ShouldFail(string invalidPin)
    {
        var result = _loginValidator.Validate(new CashierPinLoginCommand(invalidPin));
        result.IsValid.Should().BeFalse();
        result.Errors.Should().Contain(e => e.PropertyName == "Pin");
    }

    [Fact]
    public void ChangeValidator_WithValidPins_ShouldPass()
    {
        var command = new ChangeCashierPinCommand("123456", "654321");
        var result = _changeValidator.Validate(command);
        result.IsValid.Should().BeTrue();
    }

    [Fact]
    public void ChangeValidator_WithIdenticalPins_ShouldFail()
    {
        var command = new ChangeCashierPinCommand("123456", "123456");
        var result = _changeValidator.Validate(command);
        result.IsValid.Should().BeFalse();
        result.Errors.Should().Contain(e => e.ErrorMessage.Contains("different from current PIN"));
    }

    [Theory]
    [InlineData("12345", "654321")]    // Current too short
    [InlineData("123456", "65432")]    // New too short
    [InlineData("abcdef", "654321")]   // Non-numeric current
    [InlineData("123456", "abcdef")]   // Non-numeric new
    public void ChangeValidator_WithMalformedPins_ShouldFail(string current, string newPin)
    {
        var command = new ChangeCashierPinCommand(current, newPin);
        var result = _changeValidator.Validate(command);
        result.IsValid.Should().BeFalse();
    }
}
