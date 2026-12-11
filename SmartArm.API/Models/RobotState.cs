namespace SmartArm.API.Models;

public class RobotState
{
    public required int Base { get; init; }
    public required int Shoulder { get; init; }
    public required int Elbow { get; init; }
    public required int Gripper { get; init; }
}
