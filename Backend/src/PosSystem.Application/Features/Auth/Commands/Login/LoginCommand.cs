using System.Text.RegularExpressions;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using PosSystem.Application.Common.Interfaces;
using PosSystem.Application.Features.Auth.DTOs;
using PosSystem.Domain.Constants;
using PosSystem.Domain.Entities;

namespace PosSystem.Application.Features.Auth.Commands.Login;

public record LoginCommand(string PhoneNumber, string Password) : IRequest<LoginResponseDto>;

public class LoginCommandValidator : AbstractValidator<LoginCommand>
{
    // Matches Egyptian mobile phone formats: 01012345678, +201012345678, 00201012345678
    public const string EgyptianPhonePattern = @"^(?:\+?20|0020)?0?1[0125][0-9]{8}$";

    public LoginCommandValidator()
    {
        RuleFor(x => x.PhoneNumber)
            .NotEmpty().WithMessage("رقم الهاتف المحمول مطلوب.")
            .Matches(EgyptianPhonePattern).WithMessage("يرجى إدخال رقم هاتف محمول مصري صحيح (مثال: 01004799796).");

        RuleFor(x => x.Password)
            .NotEmpty().WithMessage("كلمة المرور مطلوبة.")
            .MaximumLength(100).WithMessage("كلمة المرور لا يمكن أن تتجاوز 100 حرف.");
    }
}

public class LoginCommandHandler : IRequestHandler<LoginCommand, LoginResponseDto>
{
    private readonly IApplicationDbContext _context;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IJwtTokenService _jwtTokenService;

    // Standard precomputed dummy PBKDF2 hash to mitigate user enumeration timing attacks
    private const string DummyTimingHash = "100000;dGVzdHNhbHRmb3J0aW1pbmc=;ZHVtbXloYXNoZm9ydGltaW5nZGVmZW5zZQ==";

    public LoginCommandHandler(
        IApplicationDbContext context,
        IPasswordHasher passwordHasher,
        IJwtTokenService jwtTokenService)
    {
        _context = context;
        _passwordHasher = passwordHasher;
        _jwtTokenService = jwtTokenService;
    }

    public async Task<LoginResponseDto> Handle(LoginCommand request, CancellationToken cancellationToken)
    {
        var normalizedPhone = AppUser.NormalizePhoneNumber(request.PhoneNumber);

        var user = await _context.AppUsers
            .Include(u => u.SectionPermissions)
            .FirstOrDefaultAsync(u => u.PhoneNumber == normalizedPhone, cancellationToken);

        if (user == null)
        {
            // Execute dummy computation of identical cost to prevent response latency user enumeration
            _passwordHasher.VerifyPassword(DummyTimingHash, request.Password);
            throw new UnauthorizedAccessException("رقم الهاتف أو كلمة المرور غير صحيحة.");
        }

        if (!user.IsActive)
        {
            throw new UnauthorizedAccessException("تم تعطيل هذا الحساب. يرجى التواصل مع إدارة النظام.");
        }

        if (!_passwordHasher.VerifyPassword(user.PasswordHash, request.Password))
        {
            throw new UnauthorizedAccessException("رقم الهاتف أو كلمة المرور غير صحيحة.");
        }

        var assignedSections = user.Role == Roles.Admin
            ? Sections.All.ToList()
            : user.SectionPermissions.Select(p => p.SectionKey).Distinct().ToList();

        var (token, expiresAtUtc) = _jwtTokenService.GenerateToken(user, assignedSections);

        return new LoginResponseDto(
            token,
            user.Id,
            user.FullName,
            user.PhoneNumber,
            user.Role,
            assignedSections,
            expiresAtUtc,
            user.Username);
    }
}
