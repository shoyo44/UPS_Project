namespace UpsEmployeePortal.Api.Models;

public class ActivityLog
{
    public int Id { get; set; }
    public string ActorRole { get; set; } = string.Empty;
    public int ActorId { get; set; }
    public string ActorIdentifier { get; set; } = string.Empty;
    public string Action { get; set; } = string.Empty;
    public string? Details { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
