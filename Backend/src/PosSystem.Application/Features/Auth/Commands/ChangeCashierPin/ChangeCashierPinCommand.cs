using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using PosSystem.Application.Common.Interfaces;
using PosSystem.Domain.Constants;
using PosSystem.Domain.Exceptions;

namespace PosSystem.Application.Features.Auth.Commands.ChangeCashierPin;

public record ChangeCashierPinCommand(string CurrentPin, string NewPin) : IRequest<Unit>;

public class ChangeCashierPinCommandValidator : AbstractValidator<ChangeCashierPinCommand>
{
    public const string PinPattern = "^[0-9]{6,8}$";

    public ChangeCashierPinCommandValidator()
    {
        RuleFor(x => x.CurrentPin)
            .NotEmpty().WithMessage("Current PIN is required.")
            .Matches(PinPattern).WithMessage("Current PIN must be strictly between 6 and 8 numeric digits.");

        RuleFor(x => x.NewPin)
            .NotEmpty().WithMessage("New PIN is required.")
            .Matches(PinPattern).WithMessage("New PIN must be strictly between 6 and 8 numeric digits.")
            .NotEqual(x => x.CurrentPin).WithMessage("New PIN must be different from current PIN.");
    }
}

public class ChangeCashierPinCommandHandler : IRequestHandler<ChangeCashierPinCommand, Unit>
{
    private readonly IApplicationDbContext _context;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IPinSecurityService _pinSecurityService;
    private readonly ICurrentUserService _currentUserService;

    public ChangeCashierPinCommandHandler(
        IApplicationDbContext context,
        IPasswordHasher passwordHasher,
        IPinSecurityService pinSecurityService,
        ICurrentUserService currentUserService)
    {
        _context = context;
        _passwordHasher = passwordHasher;
        _pinSecurityService = pinSecurityService;
        _currentUserService = currentUserService;
    }

    public async Task<Unit> Handle(ChangeCashierPinCommand request, CancellationToken cancellationToken)
    {
        var userId = _currentUserService.UserId;
        if (userId == null || userId <= 0)
        {
            throw new UnauthorizedAccessException("Authentication required to change PIN.");
        }

        var user = await _context.AppUsers
            .FirstOrDefaultAsync(u => u.Id == userId.Value, cancellationToken);

        if (user == null || !user.IsActive)
        {
            throw new EntityNotFoundException("AppUser", userId.Value);
        }

        if (user.Role != Roles.Cashier)
        {
            throw new BusinessRuleValidationException("NOT_A_CASHIER", "PIN management is applicable only to Cashier accounts.");
        }

        if (string.IsNullOrEmpty(user.PinHash) || !_passwordHasher.VerifyPassword(user.PinHash, request.CurrentPin.Trim()))
        {
            throw new BusinessRuleValidationException("INVALID_CURRENT_PIN", "Current PIN is incorrect.");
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
