using FluentValidation;
using MediatR;
using PosSystem.Application.Features.Auth.Commands.ChangeSharedPin;

namespace PosSystem.Application.Features.Auth.Commands.ChangeCashierPin;

/// <summary>
/// Backward-compatible alias command forwarding to shared System PIN update.
/// </summary>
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
    private readonly IMediator _mediator;

    public ChangeCashierPinCommandHandler(IMediator mediator)
    {
        _mediator = mediator;
    }

    public Task<Unit> Handle(ChangeCashierPinCommand request, CancellationToken cancellationToken)
    {
        return _mediator.Send(new ChangeSharedPinCommand(request.CurrentPin, request.NewPin), cancellationToken);
    }
}
