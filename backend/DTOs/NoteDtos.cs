using System.ComponentModel.DataAnnotations;

namespace UpsEmployeePortal.Api.DTOs;

public record NoteResponse(
    int Id,
    string Title,
    string? Content,
    string Priority,
    DateTime? DueDate,
    bool IsCompleted,
    DateTime CreatedAt,
    DateTime? UpdatedAt
);

public record CreateNoteRequest(
    [Required, MaxLength(200)] string Title,
    string? Content,
    string? Priority = "Medium",
    DateTime? DueDate = null
);

public record UpdateNoteRequest(
    [Required, MaxLength(200)] string Title,
    string? Content,
    string? Priority,
    DateTime? DueDate,
    bool IsCompleted
);
