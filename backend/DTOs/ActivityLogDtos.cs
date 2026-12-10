namespace UpsEmployeePortal.Api.DTOs;

public record ActivityLogResponse(
    int Id,
    string Action,
    string? Details,
    DateTime CreatedAt
);
