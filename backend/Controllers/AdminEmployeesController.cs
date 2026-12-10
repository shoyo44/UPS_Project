using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using UpsEmployeePortal.Api.Authorization;
using UpsEmployeePortal.Api.Data;
using UpsEmployeePortal.Api.DTOs;
using UpsEmployeePortal.Api.Models;
using UpsEmployeePortal.Api.Services;

namespace UpsEmployeePortal.Api.Controllers;

[ApiController]
[Route("api/admin/employees")]
[Authorize(Policy = AuthorizationPolicies.AdminOnly)]
public class AdminEmployeesController(AppDbContext db, ActivityLogService activityLog) : ControllerBase
{
    // Admin only registers employees (no update/delete/list CRUD for Admin).
    [HttpPost]
    public async Task<ActionResult<RegisteredEmployeeResponse>> RegisterEmployee([FromBody] RegisterEmployeeRequest request)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var exists = await db.Employees.AnyAsync(e => e.Email.ToLower() == normalizedEmail);
        if (exists)
        {
            return Conflict(new { message = "An employee with this email already exists." });
        }

        var employee = new Employee
        {
            FullName = request.FullName.Trim(),
            Phone = request.Phone.Trim(),
            Email = normalizedEmail,
            PasswordHash = PasswordService.HashPassword(request.Password),
            CreatedAt = DateTime.UtcNow
        };

        db.Employees.Add(employee);
        await db.SaveChangesAsync();

        var adminId = User.GetUserId();
        var adminIdentifier = User.FindFirstValue(ClaimTypes.Email) ?? "admin";
        await activityLog.RecordAsync(
            "Admin",
            adminId,
            adminIdentifier,
            "EmployeeRegistered",
            $"Registered employee {employee.FullName} ({employee.Email}).");

        var response = new RegisteredEmployeeResponse(
            employee.Id,
            employee.FullName,
            employee.Phone,
            employee.Email,
            employee.CreatedAt
        );

        return StatusCode(StatusCodes.Status201Created, response);
    }
}
