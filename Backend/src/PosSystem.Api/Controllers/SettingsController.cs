using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PosSystem.Application.Features.Auth.Commands.AdminResetCashierPin;
using PosSystem.Application.Features.Auth.Commands.ChangeCashierPin;
using PosSystem.Domain.Constants;

namespace PosSystem.Api.Controllers;

/// <summary>
/// Operational settings endpoints including secure Cashier PIN management.
/// </summary>
[Route("api/v1/[controller]")]
public class SettingsController : ApiControllerBase
{
    /// <summary>
    /// Update the numeric PIN of the currently authenticated cashier session.
    /// </summary>
    [HttpPut("cashier-pin")]
    [Authorize(Roles = Roles.Cashier)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> ChangeCashierPin([FromBody] ChangeCashierPinRequest request)
    {
        await Mediator.Send(new ChangeCashierPinCommand(request.CurrentPin, request.NewPin));
        return NoContent();
    }

    /// <summary>
    /// Administrator endpoint to set or reset the numeric PIN of a cashier account.
    /// </summary>
    [HttpPut("cashier-pin/{userId:int}")]
    [Authorize(Roles = Roles.Admin)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> AdminResetCashierPin(int userId, [FromBody] AdminResetCashierPinRequest request)
    {
        await Mediator.Send(new AdminResetCashierPinCommand(userId, request.NewPin));
        return NoContent();
    }
}

public record ChangeCashierPinRequest(string CurrentPin, string NewPin);
public record AdminResetCashierPinRequest(string NewPin);
