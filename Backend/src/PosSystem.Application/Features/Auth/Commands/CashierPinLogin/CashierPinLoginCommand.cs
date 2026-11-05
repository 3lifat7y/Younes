using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using PosSystem.Application.Common.Interfaces;
using PosSystem.Application.Features.Auth.DTOs;
using PosSystem.Domain.Constants;

namespace PosSystem.Application.Features.Auth.Commands.CashierPinLogin;

/// <summary>
/// Alias forwarding to shared System PIN authentication for backward compatibility.
/// </summary>
public record CashierPinLoginCommand(string Pin) : IRequest<LoginResponseDto>;

public class CashierPinLoginCommandValidator : AbstractValidator<CashierPinLoginCommand>
{
    public const string PinPattern = "^[0-9]{6,8}$";

    public CashierPinLoginCommandValidator()
    {
        RuleFor(x => x.Pin)
            .NotEmpty().WithMessage("PIN is required.")
            .Matches(PinPattern).WithMessage("PIN must be strictly between 6 and 8 numeric digits.");
    }
}

public class CashierPinLoginCommandHandler : IRequestHandler<CashierPinLoginCommand, LoginResponseDto>
{
    private readonly IApplicationDbContext _context;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IJwtTokenService _jwtTokenService;

    public CashierPinLoginCommandHandler(
        IApplicationDbContext context,
        IPasswordHasher passwordHasher,
        IJwtTokenService jwtTokenService)
    {
        _context = context;
        _passwordHasher = passwordHasher;
        _jwtTokenService = jwtTokenService;
    }

    public async Task<LoginResponseDto> Handle(CashierPinLoginCommand request, CancellationToken cancellationToken)
    {
        var pin = request.Pin.Trim();

        var authSetting = await _context.SystemAuthSettings
            .FirstOrDefaultAsync(cancellationToken);

        if (authSetting == null || string.IsNullOrWhiteSpace(authSetting.PinHash))
        {
            throw new UnauthorizedAccessException("System PIN authentication is not configured.");
        }

        if (!_passwordHasher.VerifyPassword(authSetting.PinHash, pin))
        {
            throw new UnauthorizedAccessException("Invalid PIN.");
        }

        var (token, expiresAtUtc) = _jwtTokenService.GenerateSystemToken();
        return new LoginResponseDto(token, "System", Roles.Admin, expiresAtUtc);
    }
}
