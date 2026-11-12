using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using PosSystem.Application.Common.Interfaces;
using PosSystem.Application.Features.Users.DTOs;
using PosSystem.Domain.Constants;
using PosSystem.Domain.Entities;
using PosSystem.Domain.Exceptions;

namespace PosSystem.Application.Features.Users.Commands.UpdateUser;

public record UpdateUserCommand(
    int Id,
    string FullName,
    string PhoneNumber
) : IRequest<UserSummaryDto>;

public class UpdateUserCommandValidator : AbstractValidator<UpdateUserCommand>
{
    public const string EgyptianPhonePattern = @"^(?:\+?20|0020)?0?1[0125][0-9]{8}$";

    public UpdateUserCommandValidator()
    {
        RuleFor(x => x.Id)
            .GreaterThan(0).WithMessage("معرف المستخدم غير صحيح.");

        RuleFor(x => x.FullName)
            .NotEmpty().WithMessage("اسم المستخدم بالكامل مطلوب.")
            .MinimumLength(2).WithMessage("اسم المستخدم يجب ألا يقل عن حرفين.")
            .MaximumLength(100).WithMessage("اسم المستخدم لا يمكن أن يتجاوز 100 حرف.");

        RuleFor(x => x.PhoneNumber)
            .NotEmpty().WithMessage("رقم الهاتف المحمول مطلوب.")
            .Matches(EgyptianPhonePattern).WithMessage("يرجى إدخال رقم هاتف محمول مصري صحيح (مثال: 01004799796).");
    }
}

public class UpdateUserCommandHandler : IRequestHandler<UpdateUserCommand, UserSummaryDto>
{
    private readonly IApplicationDbContext _context;

    public UpdateUserCommandHandler(IApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<UserSummaryDto> Handle(UpdateUserCommand request, CancellationToken cancellationToken)
    {
        var user = await _context.AppUsers
            .Include(u => u.SectionPermissions)
            .FirstOrDefaultAsync(u => u.Id == request.Id, cancellationToken);

        if (user == null)
        {
            throw new EntityNotFoundException(nameof(AppUser), request.Id);
        }

        var normalizedPhone = AppUser.NormalizePhoneNumber(request.PhoneNumber);

        var phoneExistsOnOther = await _context.AppUsers
            .AnyAsync(u => u.Id != request.Id && u.PhoneNumber == normalizedPhone, cancellationToken);

        if (phoneExistsOnOther)
        {
            throw new BusinessRuleValidationException(
                "PHONE_ALREADY_EXISTS",
                $"رقم الهاتف '{request.PhoneNumber}' مسجل بالفعل لمستخدم آخر.");
        }

        user.UpdateProfile(request.FullName.Trim(), normalizedPhone);
        await _context.SaveChangesAsync(cancellationToken);

        var assignedSections = user.Role == Roles.Admin
            ? Sections.All.ToList()
            : user.SectionPermissions.Select(p => p.SectionKey).Distinct().ToList();

        return new UserSummaryDto(
            user.Id,
            user.FullName,
            user.PhoneNumber,
            user.Role,
            user.IsActive,
            assignedSections,
            user.CreatedAtUtc,
            user.Username);
    }
}
