
using Microsoft.AspNetCore.Mvc;
using SmartArm.API.Interfaces;
using SmartArm.API.Models;

namespace SmartArm.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class RobotController : ControllerBase
{
    private readonly IMqttService _mqttService;

    public RobotController(IMqttService mqttService)
    {
        _mqttService = mqttService;
    }

    [HttpGet("state")]
    public IActionResult GetState()
    {
        var state = _mqttService.CurrentState;

        if (state is null)
        {
            return NotFound(new
            {
                message = "No robot state received yet."
            });
        }

        return Ok(state);
    }

    [HttpGet("status")]
    public IActionResult GetStatus()
    {
        return Ok(new
        {
            mqttConnected = _mqttService.IsConnected,
            hasRobotState = _mqttService.CurrentState != null
        });
    }

    [HttpPost("move")]
    public async Task<IActionResult> MoveServo(
        [FromBody] ServoCommand command,
        CancellationToken cancellationToken)
    {
        try
        {
            await _mqttService.MoveServoAsync(
                command.Motor,
                command.Angle!.Value,
                cancellationToken);

            return Accepted(new
            {
                message = "Command sent successfully.",
                motor = command.Motor,
                angle = command.Angle
            });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new
            {
                message = ex.Message
            });
        }
        catch (InvalidOperationException ex)
        {
            return StatusCode(503, new
            {
                message = ex.Message
            });
        }
    }

    [HttpPost("home")]
    public async Task<IActionResult> MoveHome(
        CancellationToken cancellationToken)
    {
        try
        {
            await _mqttService.MoveHomeAsync(
                cancellationToken);

            return Accepted(new
            {
                message = "Home commands sent."
            });
        }
        catch (InvalidOperationException ex)
        {
            return StatusCode(503, new
            {
                message = ex.Message
            });
        }
    }
}
