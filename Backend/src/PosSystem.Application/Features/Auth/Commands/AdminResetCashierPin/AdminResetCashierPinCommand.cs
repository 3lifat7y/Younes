using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using PosSystem.Application.Common.Interfaces;
using PosSystem.Domain.Constants;
using PosSystem.Domain.Exceptions;

namespace PosSystem.Application.Features.Auth.Commands.AdminResetCashierPin;

public record AdminResetCashierPinCommand(int UserId, string NewPin) : IRequest<Unit>;

public class AdminResetCashierPinCommandValidator : AbstractValidator<AdminResetCashierPinCommand>
{
    public const string PinPattern = "^[0-9]{6,8}$";

    public AdminResetCashierPinCommandValidator()
    {
        RuleFor(x => x.UserId)
            .GreaterThan(0).WithMessage("Valid user ID is required.");

        RuleFor(x => x.NewPin)
            .NotEmpty().WithMessage("New PIN is required.")
            .Matches(PinPattern).WithMessage("New PIN must be strictly between 6 and 8 numeric digits.");
    }
}

public class AdminResetCashierPinCommandHandler : IRequestHandler<AdminResetCashierPinCommand, Unit>
{
    private readonly IApplicationDbContext _context;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IPinSecurityService _pinSecurityService;

    public AdminResetCashierPinCommandHandler(
        IApplicationDbContext context,
        IPasswordHasher passwordHasher,
        IPinSecurityService pinSecurityService)
    {
        _context = context;
        _passwordHasher = passwordHasher;
        _pinSecurityService = pinSecurityService;
    }

    public async Task<Unit> Handle(AdminResetCashierPinCommand request, CancellationToken cancellationToken)
    {
        var user = await _context.AppUsers
            .FirstOrDefaultAsync(u => u.Id == request.UserId, cancellationToken);

        if (user == null || !user.IsActive)
        {
            throw new EntityNotFoundException("AppUser", request.UserId);
        }

        if (user.Role != Roles.Cashier)
        {
            throw new BusinessRuleValidationException("NOT_A_CASHIER", "PIN management is applicable only to Cashier accounts.");
        }

        var newPin = request.NewPin.Trim();
        var newPinLookupHash = _pinSecurityService.ComputePinLookupHash(newPin);

        // Enforce uniqueness among other active cashiers transactionally
        var isPinInUse = await _context.AppUsers
            .AnyAsync(u => u.PinLookupHash == newPinLookupHash && u.Id != user.Id && u.IsActive, cancellationToken);

        if (isPinInUse)
        {
            throw new BusinessRuleValidationException("PIN_ALREADY_IN_USE", "This PIN is already assigned to another cashier.");
        }

        var newPinHash = _passwordHasher.HashPassword(newPin);
        user.SetPin(newPinHash, newPinLookupHash);

        await _context.SaveChangesAsync(cancellationToken);
        return Unit.Value;
    }
}
