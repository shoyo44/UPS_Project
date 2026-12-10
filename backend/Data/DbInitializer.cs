using Microsoft.EntityFrameworkCore;
using UpsEmployeePortal.Api.Models;
using UpsEmployeePortal.Api.Services;

namespace UpsEmployeePortal.Api.Data;

public static class DbInitializer
{
    public static async Task InitializeAsync(IServiceProvider serviceProvider)
    {
        using var scope = serviceProvider.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        await db.Database.EnsureCreatedAsync();

        // Idempotent schema upgrades for existing LocalDB instances.
        await db.Database.ExecuteSqlRawAsync("""
            IF OBJECT_ID('dbo.EmployeeNotes', 'U') IS NOT NULL
               AND COL_LENGTH('dbo.EmployeeNotes', 'Priority') IS NULL
            BEGIN
                ALTER TABLE dbo.EmployeeNotes
                ADD Priority NVARCHAR(20) NOT NULL CONSTRAINT DF_EmployeeNotes_Priority DEFAULT 'Medium';
            END

            IF OBJECT_ID('dbo.EmployeeNotes', 'U') IS NOT NULL
               AND COL_LENGTH('dbo.EmployeeNotes', 'DueDate') IS NULL
            BEGIN
                ALTER TABLE dbo.EmployeeNotes
                ADD DueDate DATETIME2 NULL;
            END

            IF OBJECT_ID('dbo.ActivityLogs', 'U') IS NULL
            BEGIN
                CREATE TABLE dbo.ActivityLogs (
                    Id INT IDENTITY(1,1) PRIMARY KEY,
                    ActorRole NVARCHAR(30) NOT NULL,
                    ActorId INT NOT NULL,
                    ActorIdentifier NVARCHAR(200) NOT NULL,
                    Action NVARCHAR(100) NOT NULL,
                    Details NVARCHAR(500) NULL,
                    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
                );
                CREATE INDEX IX_ActivityLogs_ActorRole_ActorId_CreatedAt
                    ON dbo.ActivityLogs (ActorRole, ActorId, CreatedAt);
            END
            """);

        if (!await db.Admins.AnyAsync())
        {
            db.Admins.Add(new Admin
            {
                Username = "admin",
                PasswordHash = PasswordService.HashPassword("Admin@123"),
                FullName = "System Administrator"
            });
            await db.SaveChangesAsync();
        }
    }
}
