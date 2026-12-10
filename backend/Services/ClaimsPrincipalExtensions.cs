using System.Security.Claims;

namespace UpsEmployeePortal.Api.Services;

public static class ClaimsPrincipalExtensions
{
    public static int GetUserId(this ClaimsPrincipal user)
    {
        var raw = user.FindFirstValue(ClaimTypes.NameIdentifier);
        return int.TryParse(raw, out var id)
            ? id
            : throw new UnauthorizedAccessException("Invalid user identifier claim.");
    }
}
