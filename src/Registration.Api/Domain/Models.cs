namespace Registration.Api.Domain;

public enum Role { Student, Advisor, Registrar }

public enum EnrollmentStatus { Enrolled, Waitlisted, Dropped }

public class AppUser
{
    public string Id { get; set; } = "";
    public string Name { get; set; } = "";
    public Role Role { get; set; }
    public string? AdvisorId { get; set; }
}

public class Term
{
    public string Id { get; set; } = "";
    public string Name { get; set; } = "";
    public DateOnly DropDeadline { get; set; }
}

public class Course
{
    public string Code { get; set; } = "";
    public string Title { get; set; } = "";
    public int Credits { get; set; }
    public string? PrerequisiteCode { get; set; }
}

public class Section
{
    public string Id { get; set; } = "";
    public string CourseCode { get; set; } = "";
    public Course Course { get; set; } = null!;
    public string TermId { get; set; } = "";
    public string Instructor { get; set; } = "";
    /// <summary>Meeting days as letters: M T W R F (R = Thursday).</summary>
    public string Days { get; set; } = "";
    public TimeOnly Start { get; set; }
    public TimeOnly End { get; set; }
    public int Capacity { get; set; }
}

public class Enrollment
{
    public int Id { get; set; }
    public string StudentId { get; set; } = "";
    public string SectionId { get; set; } = "";
    public Section Section { get; set; } = null!;
    public EnrollmentStatus Status { get; set; }
    public DateTime CreatedUtc { get; set; }
}

public class CompletedCourse
{
    public int Id { get; set; }
    public string StudentId { get; set; } = "";
    public string CourseCode { get; set; } = "";
    public string Grade { get; set; } = "";
}

public class AuditRecord
{
    public int Id { get; set; }
    public DateTime AtUtc { get; set; }
    public string ActorId { get; set; } = "";
    public string Action { get; set; } = "";
    public string SectionId { get; set; } = "";
    public string Outcome { get; set; } = "";
}

public class Notice
{
    public int Id { get; set; }
    public string StudentId { get; set; } = "";
    public string Text { get; set; } = "";
    public DateTime AtUtc { get; set; }
}
