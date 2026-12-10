using Microsoft.EntityFrameworkCore;
using Registration.Api.Data;
using Registration.Api.Domain;

namespace Registration.Api.Services;

public record RegistrationResult(bool Ok, string Message, EnrollmentStatus? Status = null, int? WaitlistPosition = null)
{
    public static RegistrationResult Refused(string message) => new(false, message);
}

public class RegistrationService(RegistrationDb db, EnrollmentRules rules, IClock clock, AuditLog audit, IConfiguration config)
{
    public async Task<RegistrationResult> EnrollAsync(string studentId, string sectionId)
    {
        var section = await db.Sections.Include(s => s.Course).FirstOrDefaultAsync(s => s.Id == sectionId);
        if (section is null)
            return RegistrationResult.Refused("Section not found");

        var mine = await StudentEnrollmentsAsync(studentId, section.TermId);
        if (mine.Any(e => e.SectionId == sectionId && e.Status != EnrollmentStatus.Dropped))
            return RegistrationResult.Refused("You are already registered for this section");

        var enrolledCount = await EnrolledCountAsync(sectionId);
        var transcript = await db.CompletedCourses.Where(c => c.StudentId == studentId).ToListAsync();
        var held = mine.Where(e => e.Status == EnrollmentStatus.Enrolled).Select(e => e.Section).ToList();

        var refusal = rules.CheckCapacity(section, enrolledCount)
                      ?? rules.CheckPrerequisite(section.Course, transcript)
                      ?? rules.CheckTimeConflict(section, held)
                      ?? rules.CheckCreditLimit(section, mine);
        if (refusal is not null)
            return RegistrationResult.Refused(refusal);

        db.Enrollments.Add(new Enrollment
        {
            StudentId = studentId, SectionId = sectionId, Status = EnrollmentStatus.Enrolled, CreatedUtc = clock.Now.UtcDateTime,
        });
        audit.Write(studentId, "Enroll", sectionId, "Enrolled");
        await db.SaveChangesAsync();
        return new RegistrationResult(true, $"Enrolled in {sectionId}", EnrollmentStatus.Enrolled);
    }

    public async Task<RegistrationResult> JoinWaitlistAsync(string studentId, string sectionId)
    {
        var section = await db.Sections.Include(s => s.Course).FirstOrDefaultAsync(s => s.Id == sectionId);
        if (section is null)
            return RegistrationResult.Refused("Section not found");

        var mine = await StudentEnrollmentsAsync(studentId, section.TermId);
        if (mine.Any(e => e.SectionId == sectionId && e.Status != EnrollmentStatus.Dropped))
            return RegistrationResult.Refused("You are already registered for this section");

        if (await EnrolledCountAsync(sectionId) < section.Capacity)
            return RegistrationResult.Refused("Section has free seats: enroll instead");

        db.Enrollments.Add(new Enrollment
        {
            StudentId = studentId, SectionId = sectionId, Status = EnrollmentStatus.Waitlisted, CreatedUtc = clock.Now.UtcDateTime,
        });
        await db.SaveChangesAsync();
        var position = await db.Enrollments.CountAsync(e => e.SectionId == sectionId && e.Status == EnrollmentStatus.Waitlisted);
        return new RegistrationResult(true, $"Waitlisted for {sectionId}", EnrollmentStatus.Waitlisted, position);
    }

    public async Task<RegistrationResult> DropAsync(string studentId, string sectionId)
    {
        var enrollment = await db.Enrollments.Include(e => e.Section)
            .Where(e => e.StudentId == studentId && e.SectionId == sectionId && e.Status != EnrollmentStatus.Dropped)
            .FirstOrDefaultAsync();
        if (enrollment is null)
            return RegistrationResult.Refused("You are not registered for this section");

        // REG-106: the deadline day is included, judged in campus time.
        var term = await db.Terms.SingleAsync(t => t.Id == enrollment.Section.TermId);
        if (CampusToday() > term.DropDeadline)
            return RegistrationResult.Refused("Drop deadline has passed");

        enrollment.Status = EnrollmentStatus.Dropped;
        await db.SaveChangesAsync();
        return new RegistrationResult(true, $"Dropped {sectionId}", EnrollmentStatus.Dropped);
    }

    private DateOnly CampusToday()
    {
        var zone = TimeZoneInfo.FindSystemTimeZoneById(config["Workshop:CampusTimeZone"] ?? "America/New_York");
        return DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(clock.Now, zone).DateTime);
    }

    public Task<int> EnrolledCountAsync(string sectionId) =>
        db.Enrollments.CountAsync(e => e.SectionId == sectionId && e.Status == EnrollmentStatus.Enrolled);

    private Task<List<Enrollment>> StudentEnrollmentsAsync(string studentId, string termId) =>
        db.Enrollments.Include(e => e.Section).ThenInclude(s => s.Course)
            .Where(e => e.StudentId == studentId && e.Section.TermId == termId)
            .ToListAsync();
}
