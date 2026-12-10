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
[Route("api/employee/profile")]
[Authorize(Policy = AuthorizationPolicies.EmployeeOnly)]
public class EmployeeProfileController(
    AppDbContext db,
    IWebHostEnvironment env,
    ActivityLogService activityLog) : ControllerBase
{
    private static readonly HashSet<string> AllowedExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".jpg", ".jpeg", ".png", ".webp", ".gif"
    };

    private const long MaxFileBytes = 5 * 1024 * 1024;

    [HttpGet]
    public async Task<ActionResult<EmployeeProfileResponse>> GetProfile()
    {
        var employeeId = User.GetUserId();
        var employee = await db.Employees.AsNoTracking().FirstOrDefaultAsync(e => e.Id == employeeId);
        if (employee is null)
        {
            return NotFound(new { message = "Employee not found." });
        }

        return Ok(ToProfileResponse(employee));
    }

    [HttpPut]
    public async Task<ActionResult<EmployeeProfileResponse>> UpdateProfile([FromBody] UpdateEmployeeProfileRequest request)
    {
        var employeeId = User.GetUserId();
        var employee = await db.Employees.FirstOrDefaultAsync(e => e.Id == employeeId);
        if (employee is null)
        {
            return NotFound(new { message = "Employee not found." });
        }

        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var emailTaken = await db.Employees.AnyAsync(e => e.Id != employeeId && e.Email.ToLower() == normalizedEmail);
        if (emailTaken)
        {
            return Conflict(new { message = "Another employee is already using this email." });
        }

        employee.FullName = request.FullName.Trim();
        employee.Phone = request.Phone.Trim();
        employee.Email = normalizedEmail;
        employee.UpdatedAt = DateTime.UtcNow;

        await db.SaveChangesAsync();
        await activityLog.RecordAsync("Employee", employee.Id, employee.Email, "ProfileUpdated", "Updated name, mobile, or email.");
        return Ok(ToProfileResponse(employee));
    }

    [HttpPut("password")]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest request)
    {
        if (request.NewPassword != request.ConfirmPassword)
        {
            return BadRequest(new { message = "New password and confirmation do not match." });
        }

        var employeeId = User.GetUserId();
        var employee = await db.Employees.FirstOrDefaultAsync(e => e.Id == employeeId);
        if (employee is null)
        {
            return NotFound(new { message = "Employee not found." });
        }

        if (!PasswordService.VerifyPassword(request.CurrentPassword, employee.PasswordHash))
        {
            return BadRequest(new { message = "Current password is incorrect." });
        }

        if (request.CurrentPassword == request.NewPassword)
        {
            return BadRequest(new { message = "New password must be different from your current password." });
        }

        employee.PasswordHash = PasswordService.HashPassword(request.NewPassword);
        employee.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();
        await activityLog.RecordAsync("Employee", employee.Id, employee.Email, "PasswordChanged", "Changed account password.");

        return Ok(new { message = "Password changed successfully." });
    }

    [HttpPost("picture")]
    public async Task<ActionResult<EmployeeProfileResponse>> UploadProfilePicture(IFormFile? file)
    {
        if (file is null || file.Length == 0)
        {
            return BadRequest(new { message = "Please select an image file to upload." });
        }

        if (file.Length > MaxFileBytes)
        {
            return BadRequest(new { message = "Image size must not exceed 5 MB." });
        }

        var extension = Path.GetExtension(file.FileName);
        if (string.IsNullOrWhiteSpace(extension) || !AllowedExtensions.Contains(extension))
        {
            return BadRequest(new { message = "Only .jpg, .jpeg, .png, .webp, and .gif images are supported." });
        }

        var employeeId = User.GetUserId();
        var employee = await db.Employees.FirstOrDefaultAsync(e => e.Id == employeeId);
        if (employee is null)
        {
            return NotFound(new { message = "Employee not found." });
        }

        var webRoot = env.WebRootPath ?? Path.Combine(env.ContentRootPath, "wwwroot");
        var uploadDir = Path.Combine(webRoot, "uploads", "profiles");
        Directory.CreateDirectory(uploadDir);

        DeleteStoredPictureIfExists(webRoot, employee.ProfilePicturePath);

        var fileName = $"emp_{employee.Id}_{Guid.NewGuid():N}{extension.ToLowerInvariant()}";
        var fullPath = Path.Combine(uploadDir, fileName);

        await using (var stream = new FileStream(fullPath, FileMode.Create))
        {
            await file.CopyToAsync(stream);
        }

        employee.ProfilePicturePath = $"/uploads/profiles/{fileName}";
        employee.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();
        await activityLog.RecordAsync("Employee", employee.Id, employee.Email, "ProfilePictureUpdated", "Uploaded a new profile picture.");

        return Ok(ToProfileResponse(employee));
    }

    [HttpDelete("picture")]
    public async Task<ActionResult<EmployeeProfileResponse>> DeleteProfilePicture()
    {
        var employeeId = User.GetUserId();
        var employee = await db.Employees.FirstOrDefaultAsync(e => e.Id == employeeId);
        if (employee is null)
        {
            return NotFound(new { message = "Employee not found." });
        }

        var webRoot = env.WebRootPath ?? Path.Combine(env.ContentRootPath, "wwwroot");
        DeleteStoredPictureIfExists(webRoot, employee.ProfilePicturePath);

        employee.ProfilePicturePath = null;
        employee.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();
        await activityLog.RecordAsync("Employee", employee.Id, employee.Email, "ProfilePictureRemoved", "Removed profile picture.");

        return Ok(ToProfileResponse(employee));
    }

    private EmployeeProfileResponse ToProfileResponse(Employee employee)
    {
        string? pictureUrl = null;
        if (!string.IsNullOrWhiteSpace(employee.ProfilePicturePath))
        {
            pictureUrl = $"{Request.Scheme}://{Request.Host}{employee.ProfilePicturePath}";
        }

        return new EmployeeProfileResponse(
            employee.Id,
            employee.FullName,
            employee.Phone,
            employee.Email,
            pictureUrl,
            employee.CreatedAt,
            employee.UpdatedAt
        );
    }

    private static void DeleteStoredPictureIfExists(string webRoot, string? relativePath)
    {
        if (string.IsNullOrWhiteSpace(relativePath))
        {
            return;
        }

        var sanitized = relativePath.TrimStart('/').Replace('/', Path.DirectorySeparatorChar);
        var fullPath = Path.Combine(webRoot, sanitized);
        if (System.IO.File.Exists(fullPath))
        {
            System.IO.File.Delete(fullPath);
        }
    }
}
