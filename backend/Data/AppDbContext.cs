using Microsoft.EntityFrameworkCore;
using UpsEmployeePortal.Api.Models;

namespace UpsEmployeePortal.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Admin> Admins => Set<Admin>();
    public DbSet<Employee> Employees => Set<Employee>();
    public DbSet<EmployeeNote> EmployeeNotes => Set<EmployeeNote>();
    public DbSet<ActivityLog> ActivityLogs => Set<ActivityLog>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Admin>(entity =>
        {
            entity.ToTable("Admins");
            entity.HasKey(a => a.Id);
            entity.Property(a => a.Username).IsRequired().HasMaxLength(100);
            entity.Property(a => a.PasswordHash).IsRequired().HasMaxLength(500);
            entity.Property(a => a.FullName).IsRequired().HasMaxLength(150);
            entity.HasIndex(a => a.Username).IsUnique();
        });

        modelBuilder.Entity<Employee>(entity =>
        {
            entity.ToTable("Employees");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.FullName).IsRequired().HasMaxLength(150);
            entity.Property(e => e.Phone).IsRequired().HasMaxLength(30);
            entity.Property(e => e.Email).IsRequired().HasMaxLength(200);
            entity.Property(e => e.PasswordHash).IsRequired().HasMaxLength(500);
            entity.Property(e => e.ProfilePicturePath).HasMaxLength(500);
            entity.HasIndex(e => e.Email).IsUnique();
        });

        modelBuilder.Entity<EmployeeNote>(entity =>
        {
            entity.ToTable("EmployeeNotes");
            entity.HasKey(n => n.Id);
            entity.Property(n => n.Title).IsRequired().HasMaxLength(200);
            entity.Property(n => n.Priority).IsRequired().HasMaxLength(20).HasDefaultValue("Medium");
            entity.HasOne(n => n.Employee)
                  .WithMany(e => e.Notes)
                  .HasForeignKey(n => n.EmployeeId)
                  .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<ActivityLog>(entity =>
        {
            entity.ToTable("ActivityLogs");
            entity.HasKey(l => l.Id);
            entity.Property(l => l.ActorRole).IsRequired().HasMaxLength(30);
            entity.Property(l => l.ActorIdentifier).IsRequired().HasMaxLength(200);
            entity.Property(l => l.Action).IsRequired().HasMaxLength(100);
            entity.Property(l => l.Details).HasMaxLength(500);
            entity.HasIndex(l => new { l.ActorRole, l.ActorId, l.CreatedAt });
        });
    }
}
