using System.ComponentModel.DataAnnotations;

namespace SmartArm.API.Models;

public class ServoCommand
{
    [Required]
    public string Motor { get; set; } = string.Empty;

    [Required]
    [Range(0, 180)]
    public int? Angle { get; set; }
}
