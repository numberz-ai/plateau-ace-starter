using Registration.Api.Domain;

namespace Registration.Api.Data;

/// <summary>
/// Synthetic data for Plateau University, Fall 2026. Every name is made up.
/// POST /api/admin/reset puts the database back to exactly this state.
/// </summary>
public static class Seed
{
    public const string TermId = "FA26";
    public static readonly DateOnly DropDeadline = new(2026, 9, 18);

    static readonly string[] First = ["Avery", "Blake", "Casey", "Dana", "Emery", "Finley", "Gray", "Harper", "Indigo", "Jules",
        "Kai", "Logan", "Morgan", "Noel", "Oakley", "Parker", "Quinn", "Reese", "Sage", "Taylor"];
    static readonly string[] Last = ["Abbott", "Barros", "Castillo", "Dunn", "Eldridge", "Fontaine", "Gallo", "Hale", "Ito", "Jansen"];

    public static void Load(RegistrationDb db)
    {
        db.Users.AddRange(
            new AppUser { Id = "A01", Name = "Dr. Rivera (advisor)", Role = Role.Advisor },
            new AppUser { Id = "A02", Name = "Dr. Chen (advisor)", Role = Role.Advisor },
            new AppUser { Id = "R01", Name = "Registrar's Office", Role = Role.Registrar });
        for (var i = 1; i <= 40; i++)
        {
            db.Users.Add(new AppUser
            {
                Id = $"S{1000 + i}",
                Name = $"{First[(i - 1) % First.Length]} {Last[(i * 7) % Last.Length]}",
                Role = Role.Student,
                AdvisorId = i % 2 == 1 ? "A01" : "A02",
            });
        }

        db.Terms.Add(new Term { Id = TermId, Name = "Fall 2026", DropDeadline = DropDeadline });

        db.Courses.AddRange(
            C("CS101", "Introduction to Programming", 3), C("CS201", "Data Structures", 3, "CS101"),
            C("CS301", "Algorithms", 3, "CS201"), C("MATH101", "Calculus I", 4),
            C("MATH201", "Calculus II", 4, "MATH101"), C("ENG101", "Composition", 3),
            C("HIST110", "United States History", 3), C("ECON101", "Principles of Economics", 3),
            C("BIO110", "General Biology", 4), C("CHEM110", "General Chemistry", 4),
            C("PHYS110", "Physics I", 4, "MATH101"), C("ART105", "Drawing Studio", 2),
            C("MUS100", "Music Appreciation", 1), C("PSY101", "Introduction to Psychology", 3),
            C("STAT200", "Statistics", 3, "MATH101"));

        db.Sections.AddRange(
            S("CS101-01", "CS101", "Ada Moreno", "MWF", "09:00", "09:50", 35),
            S("CS101-02", "CS101", "Ada Moreno", "TR", "11:00", "12:15", 35),
            S("CS201-01", "CS201", "Ben Okafor", "MWF", "11:00", "11:50", 30),
            S("CS301-01", "CS301", "Ben Okafor", "TR", "13:00", "14:15", 25),
            S("MATH101-01", "MATH101", "Carla Diaz", "TR", "09:00", "10:15", 40),
            S("MATH101-02", "MATH101", "Carla Diaz", "MWF", "08:00", "08:50", 40),
            S("MATH201-01", "MATH201", "Dev Patel", "MWF", "14:00", "14:50", 30),
            S("ENG101-01", "ENG101", "Elena Rossi", "MWF", "10:00", "10:50", 25),
            S("ENG101-02", "ENG101", "Elena Rossi", "TR", "15:30", "16:45", 25),
            S("ENG101-03", "ENG101", "Grace Kim", "MWF", "10:00", "10:50", 25),
            S("HIST110-01", "HIST110", "Frank Liu", "MW", "10:30", "11:45", 30),
            S("HIST110-02", "HIST110", "Frank Liu", "MW", "15:00", "16:15", 30),
            S("ECON101-01", "ECON101", "Hana Sato", "MWF", "12:00", "12:50", 35),
            S("ECON101-02", "ECON101", "Hana Sato", "TR", "10:30", "11:45", 35),
            S("BIO110-01", "BIO110", "Ivan Petrov", "MWF", "13:00", "13:50", 30),
            S("BIO110-02", "BIO110", "Ivan Petrov", "TR", "14:00", "15:15", 30),
            S("CHEM110-01", "CHEM110", "Joy Mensah", "MWF", "11:00", "11:50", 30),
            S("CHEM110-02", "CHEM110", "Joy Mensah", "TR", "08:00", "08:50", 30),
            S("PHYS110-01", "PHYS110", "Karl Weber", "TR", "10:30", "11:45", 30),
            S("ART105-01", "ART105", "Lena Ortiz", "TR", "14:00", "15:15", 30),
            S("ART105-02", "ART105", "Lena Ortiz", "F", "13:00", "14:40", 20),
            S("MUS100-01", "MUS100", "Marco Bianchi", "MWF", "16:00", "16:50", 30),
            S("PSY101-01", "PSY101", "Nadia Haddad", "MWF", "10:50", "11:40", 30),
            S("PSY101-02", "PSY101", "Nadia Haddad", "TR", "13:00", "14:15", 30),
            S("STAT200-01", "STAT200", "Omar Farouk", "TR", "15:30", "16:45", 30));

        var t = new DateTime(2026, 8, 1, 12, 0, 0, DateTimeKind.Utc);
        void E(string student, string section, EnrollmentStatus status = EnrollmentStatus.Enrolled)
        {
            t = t.AddMinutes(1);
            db.Enrollments.Add(new Enrollment { StudentId = student, SectionId = section, Status = status, CreatedUtc = t });
        }

        // S1001: 7 credits. The default student in the guides.
        E("S1001", "ENG101-01"); E("S1001", "MATH101-01");
        // S1004: 15 credits enrolled, plus a dropped 4-credit section.
        foreach (var s in new[] { "PSY101-01", "MATH101-01", "ENG101-02", "HIST110-02", "ART105-02" }) E("S1004", s);
        E("S1004", "BIO110-01", EnrollmentStatus.Dropped);
        // S1005: 16 credits enrolled.
        foreach (var s in new[] { "CS101-02", "MATH101-02", "CHEM110-01", "PSY101-02", "ART105-02" }) E("S1005", s);
        // S1003 holds BIO110-02, which clashes with ART105-01.
        E("S1003", "BIO110-02");
        // ART105-01: full (30 of 30). MUS100-01: 29 of 30.
        for (var i = 10; i <= 39; i++) E($"S{1000 + i}", "ART105-01");
        for (var i = 11; i <= 39; i++) E($"S{1000 + i}", "MUS100-01");
        // ART105-01 waitlist, in order: S1003 (now has a clash), then S1040, then S1002.
        E("S1003", "ART105-01", EnrollmentStatus.Waitlisted);
        E("S1040", "ART105-01", EnrollmentStatus.Waitlisted);
        E("S1002", "ART105-01", EnrollmentStatus.Waitlisted);

        db.CompletedCourses.AddRange(
            G("S1002", "CS101", "A"), G("S1002", "MATH101", "B+"),
            G("S1007", "CS101", "C-"), G("S1007", "MATH101", "B"),
            G("S1008", "CS101", "B"), G("S1008", "MATH101", "C"),
            G("S1009", "CS101", "F"),
            G("S1004", "CS101", "B-"), G("S1004", "MATH101", "A-"));

        db.SaveChanges();
    }

    static Course C(string code, string title, int credits, string? prereq = null) =>
        new() { Code = code, Title = title, Credits = credits, PrerequisiteCode = prereq };

    static Section S(string id, string course, string instructor, string days, string start, string end, int capacity) =>
        new()
        {
            Id = id, CourseCode = course, TermId = TermId, Instructor = instructor, Days = days,
            Start = TimeOnly.Parse(start), End = TimeOnly.Parse(end), Capacity = capacity,
        };

    static CompletedCourse G(string student, string course, string grade) =>
        new() { StudentId = student, CourseCode = course, Grade = grade };
}
