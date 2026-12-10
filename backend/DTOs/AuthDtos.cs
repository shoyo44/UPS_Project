using System.ComponentModel.DataAnnotations;

namespace UpsEmployeePortal.Api.DTOs;

public record AdminLoginRequest(
    [Required] string Username,
    [Required] string Password
);

public record EmployeeLoginRequest(
    [Required, EmailAddress] string Email,
    [Required] string Password
);

public record AuthResponse(
    string Token,
    string Role,
    int UserId,
    string FullName,
    string Identifier
);

public record CurrentUserResponse(
    int UserId,
    string Role,
    string FullName,
    string Identifier,
    IReadOnlyList<string> Permissions
);
