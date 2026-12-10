using Registration.Api.Domain;
using Registration.Api.Services;

namespace Registration.Tests;

public class EnrollmentRulesTests
{
    private readonly EnrollmentRules _rules = new();

    private static Section Sec(string id, string days, string start, string end, int capacity = 30, int credits = 3, string? prereq = null) =>
        new()
        {
            Id = id, Days = days, Start = TimeOnly.Parse(start), End = TimeOnly.Parse(end), Capacity = capacity,
            Course = new Course { Code = id.Split('-')[0], Credits = credits, PrerequisiteCode = prereq },
        };

    [Test]
    public void Capacity_passes_when_seats_are_free()
    {
        Assert.That(_rules.CheckCapacity(Sec("X-01", "MWF", "09:00", "09:50"), enrolledCount: 10), Is.Null);
    }

    [Test]
    public void Prerequisite_passes_when_course_has_none()
    {
        var course = new Course { Code = "ENG101" };
        Assert.That(_rules.CheckPrerequisite(course, []), Is.Null);
    }

    [Test]
    public void Prerequisite_refused_when_course_never_taken()
    {
        var course = new Course { Code = "CS201", PrerequisiteCode = "CS101" };
        Assert.That(_rules.CheckPrerequisite(course, []), Does.Contain("CS101"));
    }

    [Test]
    public void Sections_on_different_days_do_not_conflict()
    {
        var held = new[] { Sec("A-01", "MWF", "10:00", "10:50") };
        Assert.That(_rules.CheckTimeConflict(Sec("B-01", "TR", "10:00", "11:15"), held), Is.Null);
    }

    [Test]
    public void Same_day_and_same_start_conflict()
    {
        var held = new[] { Sec("A-01", "MWF", "10:00", "10:50") };
        Assert.That(_rules.CheckTimeConflict(Sec("B-01", "MW", "10:00", "11:15"), held), Does.Contain("A-01"));
    }

    [Test]
    public void Grade_ladder_orders_letter_grades()
    {
        Assert.Multiple(() =>
        {
            Assert.That(Grades.AtLeast("B", "C"), Is.True);
            Assert.That(Grades.AtLeast("D", "C"), Is.False);
        });
    }
}
