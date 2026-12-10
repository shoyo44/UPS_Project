using System.ComponentModel.DataAnnotations;

namespace UpsEmployeePortal.Api.DTOs;

public record RegisterEmployeeRequest(
    [Required, MaxLength(150)] string FullName,
    [Required, MaxLength(30)] string Phone,
    [Required, EmailAddress, MaxLength(200)] string Email,
    [Required, MinLength(6)] string Password
);

public record RegisteredEmployeeResponse(
    int Id,
    string FullName,
    string Phone,
    string Email,
    DateTime CreatedAt
);

public record EmployeeProfileResponse(
    int Id,
    string FullName,
    string Phone,
    string Email,
    string? ProfilePictureUrl,
    DateTime CreatedAt,
    DateTime? UpdatedAt
);

public record UpdateEmployeeProfileRequest(
    [Required, MaxLength(150)] string FullName,
    [Required, MaxLength(30)] string Phone,
    [Required, EmailAddress, MaxLength(200)] string Email
);

public record ChangePasswordRequest(
    [Required] string CurrentPassword,
    [Required, MinLength(6)] string NewPassword,
    [Required] string ConfirmPassword
);
