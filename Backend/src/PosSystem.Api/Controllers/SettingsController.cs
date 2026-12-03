using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PosSystem.Application.Features.Settings.Commands;
using PosSystem.Application.Features.Settings.DTOs;
using PosSystem.Application.Features.Settings.Queries;
using PosSystem.Domain.Constants;

namespace PosSystem.Api.Controllers;

/// <summary>
/// Operational settings endpoints including configurable inactivity auto-lock timeout.
/// </summary>
[Authorize]
[Route("api/v1/[controller]")]
public class SettingsController : ApiControllerBase
{
    /// <summary>
    /// Retrieve the configured inactivity auto-lock duration in minutes.
    /// Accessible to all authenticated operators so terminal auto-lock stays synchronized.
    /// </summary>
    [HttpGet("auto-lock")]
    [ProducesResponseType(typeof(AutoLockSettingDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<AutoLockSettingDto>> GetAutoLockSetting()
    {
        var result = await Mediator.Send(new GetAutoLockSettingQuery());
        return Ok(result);
    }

    /// <summary>
    /// Update the configured inactivity auto-lock duration in minutes.
    /// Valid range: 1 to 180 minutes.
    /// </summary>
    [HttpPut("auto-lock")]
    [Authorize(Policy = "Section.Settings")]
    [ProducesResponseType(typeof(AutoLockSettingDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<AutoLockSettingDto>> UpdateAutoLockSetting([FromBody] UpdateAutoLockSettingRequest request)
    {
        var result = await Mediator.Send(new UpdateAutoLockSettingCommand(request.AutoLockTimeoutMinutes));
        return Ok(result);
    }

    /// <summary>
    /// Admin-only endpoint to download a compressed full database backup (.zip).
    /// </summary>
    [HttpGet("database-backup")]
    [Authorize(Roles = Roles.Admin)]
    [ProducesResponseType(typeof(FileContentResult), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> DownloadDatabaseBackup()
    {
        var result = await Mediator.Send(new DownloadDatabaseBackupQuery());
        return File(result.Content, result.ContentType, result.FileName);
    }
}
