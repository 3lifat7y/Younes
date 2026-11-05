using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using PosSystem.Application.Common.Interfaces;
using PosSystem.Domain.Exceptions;

namespace PosSystem.Application.Features.Auth.Commands.ChangeUsername;

public record ChangeUsernameCommand(string NewUsername) : IRequest<Unit>;

public class ChangeUsernameCommandValidator : AbstractValidator<ChangeUsernameCommand>
{
    public ChangeUsernameCommandValidator()
    {
        RuleFor(x => x.NewUsername)
            .NotEmpty().WithMessage("New username is required.")
            .MinimumLength(3).WithMessage("Username must be at least 3 characters.")
            .MaximumLength(100).WithMessage("Username cannot exceed 100 characters.")
            .Matches(@"^[a-zA-Z0-9_\.]+$").WithMessage("Username can only contain alphanumeric characters, underscores, and dots.");
    }
}

public class ChangeUsernameCommandHandler : IRequestHandler<ChangeUsernameCommand, Unit>
{
    private readonly IApplicationDbContext _context;
    private readonly ICurrentUserService _currentUserService;

    public ChangeUsernameCommandHandler(IApplicationDbContext context, ICurrentUserService currentUserService)
    {
        _context = context;
        _currentUserService = currentUserService;
    }

    public async Task<Unit> Handle(ChangeUsernameCommand request, CancellationToken cancellationToken)
    {
        var currentUserId = _currentUserService.UserId;
        if (!currentUserId.HasValue)
        {
            throw new UnauthorizedAccessException("Authentication is required to change username.");
        }

        var newUsername = request.NewUsername.Trim();

        // Check uniqueness across entire database (cannot take an existing username, including current one)
        var isTaken = await _context.AppUsers
            .AnyAsync(u => u.Username.ToLower() == newUsername.ToLower(), cancellationToken);

        if (isTaken)
        {
            throw new BusinessRuleValidationException("USERNAME_ALREADY_TAKEN", $"The username '{newUsername}' is already taken.");
        }

        var user = await _context.AppUsers
            .FirstOrDefaultAsync(u => u.Id == currentUserId.Value, cancellationToken);

        if (user == null)
        {
            throw new EntityNotFoundException("AppUser", currentUserId.Value);
        }

        user.ChangeUsername(newUsername);
        await _context.SaveChangesAsync(cancellationToken);

        return Unit.Value;
    }
}
