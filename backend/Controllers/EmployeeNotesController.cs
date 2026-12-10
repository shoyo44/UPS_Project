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
[Route("api/employee/notes")]
[Authorize(Policy = AuthorizationPolicies.EmployeeOnly)]
public class EmployeeNotesController(AppDbContext db, IAuthorizationService authorizationService) : ControllerBase
{
    private static readonly Dictionary<string, string> AllowedPriorities = new(StringComparer.OrdinalIgnoreCase)
    {
        ["Low"] = "Low",
        ["Medium"] = "Medium",
        ["High"] = "High"
    };

    [HttpGet]
    public async Task<ActionResult<List<NoteResponse>>> GetNotes()
    {
        var employeeId = User.GetUserId();
        var notes = await db.EmployeeNotes
            .AsNoTracking()
            .Where(n => n.EmployeeId == employeeId)
            .OrderByDescending(n => n.UpdatedAt ?? n.CreatedAt)
            .Select(n => ToResponse(n))
            .ToListAsync();

        return Ok(notes);
    }

    [HttpPost]
    public async Task<ActionResult<NoteResponse>> CreateNote([FromBody] CreateNoteRequest request)
    {
        if (!TryNormalizePriority(request.Priority, out var priority))
        {
            return BadRequest(new { message = "Priority must be Low, Medium, or High." });
        }

        var employeeId = User.GetUserId();
        var note = new EmployeeNote
        {
            EmployeeId = employeeId,
            Title = request.Title.Trim(),
            Content = string.IsNullOrWhiteSpace(request.Content) ? null : request.Content.Trim(),
            Priority = priority,
            DueDate = request.DueDate?.Date,
            IsCompleted = false,
            CreatedAt = DateTime.UtcNow
        };

        db.EmployeeNotes.Add(note);
        await db.SaveChangesAsync();

        return StatusCode(StatusCodes.Status201Created, ToResponse(note));
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<NoteResponse>> UpdateNote(int id, [FromBody] UpdateNoteRequest request)
    {
        if (!TryNormalizePriority(request.Priority, out var priority))
        {
            return BadRequest(new { message = "Priority must be Low, Medium, or High." });
        }

        var note = await db.EmployeeNotes.FirstOrDefaultAsync(n => n.Id == id);
        if (note is null)
        {
            return NotFound(new { message = "Note not found." });
        }

        var authResult = await authorizationService.AuthorizeAsync(User, note, AuthorizationPolicies.NoteOwner);
        if (!authResult.Succeeded)
        {
            return Forbid();
        }

        note.Title = request.Title.Trim();
        note.Content = string.IsNullOrWhiteSpace(request.Content) ? null : request.Content.Trim();
        note.Priority = priority;
        note.DueDate = request.DueDate?.Date;
        note.IsCompleted = request.IsCompleted;
        note.UpdatedAt = DateTime.UtcNow;

        await db.SaveChangesAsync();
        return Ok(ToResponse(note));
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteNote(int id)
    {
        var note = await db.EmployeeNotes.FirstOrDefaultAsync(n => n.Id == id);
        if (note is null)
        {
            return NotFound(new { message = "Note not found." });
        }

        var authResult = await authorizationService.AuthorizeAsync(User, note, AuthorizationPolicies.NoteOwner);
        if (!authResult.Succeeded)
        {
            return Forbid();
        }

        db.EmployeeNotes.Remove(note);
        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("completed")]
    public async Task<ActionResult<object>> ClearCompleted()
    {
        var employeeId = User.GetUserId();
        var completedNotes = await db.EmployeeNotes
            .Where(n => n.EmployeeId == employeeId && n.IsCompleted)
            .ToListAsync();

        if (completedNotes.Count > 0)
        {
            db.EmployeeNotes.RemoveRange(completedNotes);
            await db.SaveChangesAsync();
        }

        return Ok(new { deletedCount = completedNotes.Count });
    }

    private static bool TryNormalizePriority(string? raw, out string normalized)
    {
        if (string.IsNullOrWhiteSpace(raw))
        {
            normalized = "Medium";
            return true;
        }
        return AllowedPriorities.TryGetValue(raw.Trim(), out normalized!);
    }

    private static NoteResponse ToResponse(EmployeeNote n) =>
        new(n.Id, n.Title, n.Content, n.Priority, n.DueDate, n.IsCompleted, n.CreatedAt, n.UpdatedAt);
}
