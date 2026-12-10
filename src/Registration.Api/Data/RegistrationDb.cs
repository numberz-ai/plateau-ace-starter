using Microsoft.EntityFrameworkCore;
using Registration.Api.Domain;

namespace Registration.Api.Data;

public class RegistrationDb(DbContextOptions<RegistrationDb> options) : DbContext(options)
{
    public DbSet<AppUser> Users => Set<AppUser>();
    public DbSet<Term> Terms => Set<Term>();
    public DbSet<Course> Courses => Set<Course>();
    public DbSet<Section> Sections => Set<Section>();
    public DbSet<Enrollment> Enrollments => Set<Enrollment>();
    public DbSet<CompletedCourse> CompletedCourses => Set<CompletedCourse>();
    public DbSet<AuditRecord> AuditRecords => Set<AuditRecord>();
    public DbSet<Notice> Notices => Set<Notice>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<Course>().HasKey(c => c.Code);
        b.Entity<AppUser>().Property(u => u.Role).HasConversion<string>();
        b.Entity<Enrollment>().Property(e => e.Status).HasConversion<string>();
        b.Entity<Enrollment>().HasIndex(e => new { e.StudentId, e.SectionId });
        b.Entity<Section>().HasOne(s => s.Course).WithMany().HasForeignKey(s => s.CourseCode);
    }
}
