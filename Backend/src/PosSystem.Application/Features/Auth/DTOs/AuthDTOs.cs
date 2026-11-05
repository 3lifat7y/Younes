namespace PosSystem.Application.Features.Auth.DTOs;

public record LoginResponseDto(
    string Token,
    string Username,
    string Role,
    DateTime ExpiresAtUtc
);

public record UserProfileDto(
    int Id,
    string Username,
    string Role,
    bool IsActive,
    DateTime CreatedAtUtc
);
