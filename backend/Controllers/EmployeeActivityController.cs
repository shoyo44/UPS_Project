using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using UpsEmployeePortal.Api.Authorization;
using UpsEmployeePortal.Api.Data;
using UpsEmployeePortal.Api.DTOs;
using UpsEmployeePortal.Api.Services;

namespace UpsEmployeePortal.Api.Controllers;

[ApiController]
[Route("api/employee/activity")]
[Authorize(Policy = AuthorizationPolicies.EmployeeOnly)]
public class EmployeeActivityController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<ActivityLogResponse>>> GetRecentActivity([FromQuery] int limit = 15)
    {
        var employeeId = User.GetUserId();
        var clamped = Math.Clamp(limit, 1, 50);

        var items = await db.ActivityLogs
            .AsNoTracking()
            .Where(l => l.ActorRole == "Employee" && l.ActorId == employeeId)
            .OrderByDescending(l => l.CreatedAt)
            .Take(clamped)
            .Select(l => new ActivityLogResponse(l.Id, l.Action, l.Details, l.CreatedAt))
            .ToListAsync();

        return Ok(items);
    }
}
