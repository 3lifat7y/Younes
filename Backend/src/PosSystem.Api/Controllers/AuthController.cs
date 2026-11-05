using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using PosSystem.Application.Features.Auth.Commands.PinLogin;
using PosSystem.Application.Features.Auth.DTOs;
using PosSystem.Application.Features.Auth.Queries.GetCurrentUser;

namespace PosSystem.Api.Controllers;

/// <summary>
/// Authentication endpoints powered exclusively by the single shared System PIN.
/// </summary>
[EnableRateLimiting("AuthRateLimit")]
public class AuthController : ApiControllerBase
{
    /// <summary>
    /// Authenticate via the shared System PIN and issue an Admin-scoped JWT bearer token.
    /// </summary>
    [HttpPost("login")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(LoginResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<LoginResponseDto>> Login([FromBody] LoginRequest request)
    {
        var result = await Mediator.Send(new PinLoginCommand(request.Pin));
        return Ok(result);
    }

    /// <summary>
    /// Get details and active role claims of current authenticated session.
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

/// <summary>
/// Login request containing the single shared System PIN.
/// </summary>
public record LoginRequest(string Pin);
