using System.Text.RegularExpressions;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using PosSystem.Application.Common.Interfaces;
using PosSystem.Application.Features.Auth.DTOs;
using PosSystem.Domain.Constants;
using PosSystem.Domain.Entities;
using PosSystem.Domain.Exceptions;

namespace PosSystem.Application.Features.Auth.Commands.CashierPinLogin;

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
    private const int MaxFailedAttempts = 5;
    private static readonly TimeSpan LockoutDuration = TimeSpan.FromMinutes(15);

    private readonly IApplicationDbContext _context;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IPinSecurityService _pinSecurityService;
    private readonly IJwtTokenService _jwtTokenService;
    private readonly IDateTimeProvider _dateTimeProvider;

    public CashierPinLoginCommandHandler(
        IApplicationDbContext context,
        IPasswordHasher passwordHasher,
        IPinSecurityService pinSecurityService,
        IJwtTokenService jwtTokenService,
        IDateTimeProvider dateTimeProvider)
    {
        _context = context;
        _passwordHasher = passwordHasher;
        _pinSecurityService = pinSecurityService;
        _jwtTokenService = jwtTokenService;
        _dateTimeProvider = dateTimeProvider;
    }

    public async Task<LoginResponseDto> Handle(CashierPinLoginCommand request, CancellationToken cancellationToken)
    {
        var now = _dateTimeProvider.UtcNow;
        var pin = request.Pin.Trim();
        var lookupHash = _pinSecurityService.ComputePinLookupHash(pin);

        // 1. Fast O(1) indexed lookup using deterministic peppered HMAC blind index
        var cashier = await _context.AppUsers
            .FirstOrDefaultAsync(u => u.PinLookupHash == lookupHash && u.Role == Roles.Cashier && u.IsActive, cancellationToken);

        if (cashier != null)
        {
            if (cashier.IsPinLockedOut(now))
            {
                throw new UnauthorizedAccessException("Account is temporarily locked due to excessive failed attempts. Please try again later.");
            }

            if (!string.IsNullOrEmpty(cashier.PinHash) && _passwordHasher.VerifyPassword(cashier.PinHash, pin))
            {
                // Reset lockout status upon successful authentication
                cashier.ResetPinLockout();
                await _context.SaveChangesAsync(cancellationToken);

                var (token, expiresAtUtc) = _jwtTokenService.GenerateToken(cashier);
                return new LoginResponseDto(token, cashier.Username, cashier.Role, expiresAtUtc);
            }
        }

        // 2. On failed attempt, record failure against active cashiers to enforce lockout threshold
        var activeCashiers = await _context.AppUsers
            .Where(u => u.Role == Roles.Cashier && u.IsActive && u.PinHash != null)
            .ToListAsync(cancellationToken);

        bool hasLockedOut = false;
        foreach (var c in activeCashiers)
        {
            if (c.IsPinLockedOut(now))
            {
                hasLockedOut = true;
            }
            else
            {
                c.RecordFailedPinAttempt(MaxFailedAttempts, LockoutDuration, now);
            }
        }

        await _context.SaveChangesAsync(cancellationToken);

        throw new UnauthorizedAccessException(hasLockedOut
            ? "Account is temporarily locked due to excessive failed attempts. Please try again later."
            : "Invalid PIN or account locked.");
    }
}
