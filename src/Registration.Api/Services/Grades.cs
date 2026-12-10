namespace Registration.Api.Services;

public static class Grades
{
    private static readonly string[] Ladder = ["F", "D-", "D", "D+", "C-", "C", "C+", "B-", "B", "B+", "A-", "A", "A+"];

    public const string MinimumForPrerequisite = "C";

    public static bool IsValid(string grade) => Array.IndexOf(Ladder, grade) >= 0;

    public static bool AtLeast(string grade, string minimum) =>
        Array.IndexOf(Ladder, grade) >= Array.IndexOf(Ladder, minimum);
}
