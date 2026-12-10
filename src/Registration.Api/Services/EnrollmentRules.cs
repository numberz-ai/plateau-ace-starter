using Registration.Api.Domain;

namespace Registration.Api.Services;

/// <summary>
/// The registration rules from REG-102 to REG-105. Each check returns null when the
/// rule passes, or the message to show the student when it does not.
/// </summary>
public class EnrollmentRules
{
    public const int CreditLimit = 18;

    public string? CheckCapacity(Section section, int enrolledCount)
    {
        if (enrolledCount > section.Capacity)
            return "Section is full";
        return null;
    }

    public string? CheckPrerequisite(Course course, IEnumerable<CompletedCourse> transcript)
    {
        if (course.PrerequisiteCode is null)
            return null;
        var passed = transcript.Any(c => c.CourseCode == course.PrerequisiteCode);
        return passed ? null : $"Prerequisite not met: {course.PrerequisiteCode} with grade {Grades.MinimumForPrerequisite} or better";
    }

    public string? CheckTimeConflict(Section wanted, IEnumerable<Section> held)
    {
        foreach (var h in held)
        {
            if (SharesDay(h, wanted) && h.Start == wanted.Start)
                return $"Time conflict with {h.Id}";
        }
        return null;
    }

    public string? CheckCreditLimit(Section wanted, IEnumerable<Enrollment> studentEnrollments)
    {
        // REG-105: only Enrolled sections count toward the limit.
        var credits = studentEnrollments.Where(e => e.Status == EnrollmentStatus.Enrolled).Sum(e => e.Section.Course.Credits);
        if (credits + wanted.Course.Credits > CreditLimit)
            return $"Credit limit {CreditLimit} reached";
        return null;
    }

    public static bool SharesDay(Section a, Section b) => a.Days.Any(d => b.Days.Contains(d));
}
