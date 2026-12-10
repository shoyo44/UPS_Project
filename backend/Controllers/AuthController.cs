using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using UpsEmployeePortal.Api.Data;
using UpsEmployeePortal.Api.DTOs;
using UpsEmployeePortal.Api.Services;

namespace UpsEmployeePortal.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController(
    AppDbContext db,
    JwtTokenService jwtService,
    ActivityLogService activityLog) : ControllerBase
{
    [HttpPost("admin/login")]
    public async Task<ActionResult<AuthResponse>> AdminLogin([FromBody] AdminLoginRequest request)
    {
        var username = request.Username.Trim();
        var admin = await db.Admins.FirstOrDefaultAsync(a => a.Username == username);

        if (admin is null || !PasswordService.VerifyPassword(request.Password, admin.PasswordHash))
        {
            return Unauthorized(new { message = "Invalid admin username or password." });
        }

        await activityLog.RecordAsync("Admin", admin.Id, admin.Username, "AdminLogin", "Signed in to Admin Portal.");
        var token = jwtService.GenerateToken(admin.Id, admin.Username, admin.FullName, "Admin");
        return Ok(new AuthResponse(token, "Admin", admin.Id, admin.FullName, admin.Username));
    }

    [HttpPost("employee/login")]
    public async Task<ActionResult<AuthResponse>> EmployeeLogin([FromBody] EmployeeLoginRequest request)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var employee = await db.Employees.FirstOrDefaultAsync(e => e.Email.ToLower() == email);

        if (employee is null || !PasswordService.VerifyPassword(request.Password, employee.PasswordHash))
        {
            return Unauthorized(new { message = "Invalid employee email or password." });
        }

        await activityLog.RecordAsync("Employee", employee.Id, employee.Email, "EmployeeLogin", "Signed in to Employee Portal.");
        var token = jwtService.GenerateToken(employee.Id, employee.Email, employee.FullName, "Employee");
        return Ok(new AuthResponse(token, "Employee", employee.Id, employee.FullName, employee.Email));
    }

    [Authorize]
    [HttpGet("me")]
    public ActionResult<CurrentUserResponse> GetCurrentUser()
    {
        var userId = User.GetUserId();
        var role = User.FindFirstValue(ClaimTypes.Role) ?? string.Empty;
        var fullName = User.FindFirstValue(ClaimTypes.Name) ?? string.Empty;
        var identifier = User.FindFirstValue(ClaimTypes.Email) ?? string.Empty;

        IReadOnlyList<string> permissions = role switch
        {
            "Admin" => ["employee:register"],
            "Employee" => ["home:crud", "profile:read", "profile:update", "profile:picture"],
            _ => []
        };

        return Ok(new CurrentUserResponse(userId, role, fullName, identifier, permissions));
    }
}
