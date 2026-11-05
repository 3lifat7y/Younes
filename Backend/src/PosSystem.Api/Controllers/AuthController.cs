using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using PosSystem.Application.Features.Auth.Commands.ChangePassword;
using PosSystem.Application.Features.Auth.Commands.ChangeUsername;
using PosSystem.Application.Features.Auth.Commands.Login;
using PosSystem.Application.Features.Auth.Commands.PinLogin;
using PosSystem.Application.Features.Auth.DTOs;
using PosSystem.Application.Features.Auth.Queries.GetCurrentUser;

namespace PosSystem.Api.Controllers;

/// <summary>
/// Authentication and POS access management powered by the shared System PIN.
/// </summary>
[EnableRateLimiting("AuthRateLimit")]
public class AuthController : ApiControllerBase
{
    /// <summary>
    /// Authenticate via the shared System PIN (or administrative credentials) and issue a signed JWT bearer token.
    /// </summary>
    [HttpPost("login")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(LoginResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<LoginResponseDto>> Login([FromBody] UnifiedLoginRequest request)
    {
        if (!string.IsNullOrWhiteSpace(request.Pin))
        {
            var result = await Mediator.Send(new PinLoginCommand(request.Pin));
            return Ok(result);
        }

        if (!string.IsNullOrWhiteSpace(request.Username) && !string.IsNullOrWhiteSpace(request.Password))
        {
            var result = await Mediator.Send(new LoginCommand(request.Username, request.Password));
            return Ok(result);
        }

        return BadRequest(new ProblemDetails
        {
            Status = StatusCodes.Status400BadRequest,
            Title = "Bad Request",
            Detail = "Shared PIN is required for authentication."
        });
    }

    /// <summary>
    /// Authenticate via the shared System PIN and issue an Admin-scoped JWT bearer token.
    /// </summary>
    [HttpPost("cashier-pin")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(LoginResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<LoginResponseDto>> CashierPinLogin([FromBody] PinLoginCommand command)
    {
        var result = await Mediator.Send(command);
        return Ok(result);
    }

    /// <summary>
    /// Change username of the currently authenticated user (REQ-SET-01).
    /// </summary>
    [HttpPost("change-username")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> ChangeUsername([FromBody] ChangeUsernameCommand command)
    {
        await Mediator.Send(command);
        return NoContent();
    }

    /// <summary>
    /// Change password of the currently authenticated user (REQ-SET-02).
    /// </summary>
    [HttpPost("change-password")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordCommand command)
    {
        await Mediator.Send(command);
        return NoContent();
    }

    /// <summary>
    /// Get details and active role claims of current authenticated user.
    /// </summary>
    [HttpGet("me")]
    [Authorize]
    [ProducesResponseType(typeof(UserProfileDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<UserProfileDto>> GetCurrentUser()
    {
        var result = await Mediator.Send(new GetCurrentUserQuery());
        return Ok(result);
    }
}

public record UnifiedLoginRequest(string? Pin = null, string? Username = null, string? Password = null);
