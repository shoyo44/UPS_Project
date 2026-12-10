using UpsEmployeePortal.Api.Data;
using UpsEmployeePortal.Api.Models;

namespace UpsEmployeePortal.Api.Services;

public class ActivityLogService(AppDbContext db)
{
    public async Task RecordAsync(
        string actorRole,
        int actorId,
        string actorIdentifier,
        string action,
        string? details = null)
    {
        db.ActivityLogs.Add(new ActivityLog
        {
            ActorRole = actorRole,
            ActorId = actorId,
            ActorIdentifier = actorIdentifier,
            Action = action,
            Details = details,
            CreatedAt = DateTime.UtcNow
        });

        await db.SaveChangesAsync();
    }
}
