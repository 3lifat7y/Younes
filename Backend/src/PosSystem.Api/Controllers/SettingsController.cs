using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PosSystem.Application.Features.Auth.Commands.ChangeSharedPin;

namespace PosSystem.Api.Controllers;

/// <summary>
/// Operational settings endpoints including secure shared System PIN management.
/// </summary>
[Route("api/v1/[controller]")]
public class SettingsController : ApiControllerBase
{
    /// <summary>
    /// Update the shared system numeric PIN for POS access.
    /// Current PIN is mandatory and verified against stored hash before replacing.
    /// </summary>
    [HttpPut("pin")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> ChangePin([FromBody] ChangePinRequest request)
    {
        await Mediator.Send(new ChangeSharedPinCommand(request.CurrentPin, request.NewPin));
        return NoContent();
    }

    /// <summary>
    /// Backward-compatible alias to update the shared system PIN.
    /// </summary>
    [HttpPut("cashier-pin")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> ChangeCashierPin([FromBody] ChangePinRequest request)
    {
        await Mediator.Send(new ChangeSharedPinCommand(request.CurrentPin, request.NewPin));
        return NoContent();
    }
}

public record ChangePinRequest(string CurrentPin, string NewPin);
public record ChangeCashierPinRequest(string CurrentPin, string NewPin);
