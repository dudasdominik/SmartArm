using SmartArm.API.Models;

namespace SmartArm.API.Interfaces;

public interface IMqttService
{
    bool IsConnected { get; }

    RobotState? CurrentState { get; }

    Task MoveServoAsync(
        string motor,
        int angle,
        CancellationToken cancellationToken = default
    );

    Task MoveHomeAsync(
        CancellationToken cancellationToken = default
    );
}
