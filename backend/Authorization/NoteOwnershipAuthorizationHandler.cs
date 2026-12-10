using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using UpsEmployeePortal.Api.Models;

namespace UpsEmployeePortal.Api.Authorization;

public class NoteOwnerRequirement : IAuthorizationRequirement;

public class NoteOwnershipAuthorizationHandler : AuthorizationHandler<NoteOwnerRequirement, EmployeeNote>
{
    protected override Task HandleRequirementAsync(
        AuthorizationHandlerContext context,
        NoteOwnerRequirement requirement,
        EmployeeNote resource)
    {
        var userIdRaw = context.User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (context.User.IsInRole("Employee")
            && int.TryParse(userIdRaw, out var userId)
            && resource.EmployeeId == userId)
        {
            context.Succeed(requirement);
        }

        return Task.CompletedTask;
    }
}
