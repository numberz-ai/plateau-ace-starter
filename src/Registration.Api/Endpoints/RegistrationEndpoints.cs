using Microsoft.EntityFrameworkCore;
using Registration.Api.Data;
using Registration.Api.Domain;
using Registration.Api.Services;

namespace Registration.Api.Endpoints;

public record SectionRequest(string SectionId);
public record ClockRequest(DateTimeOffset Now);

public static class RegistrationEndpoints
{
    public static void MapRegistration(this WebApplication app)
    {
        var api = app.MapGroup("/api");

        api.MapGet("/users", async (RegistrationDb db) =>
            await db.Users.OrderBy(u => u.Role).ThenBy(u => u.Id)
                .Select(u => new { u.Id, u.Name, Role = u.Role.ToString() }).ToListAsync());

        api.MapGet("/me", async (HttpContext http, RegistrationDb db) =>
            await CurrentUser.GetAsync(http, db) is { } me
                ? Results.Ok(new { me.Id, me.Name, Role = me.Role.ToString(), me.AdvisorId })
                : Results.Unauthorized());

        api.MapGet("/terms/current", async (RegistrationDb db) =>
            await db.Terms.Select(t => new { t.Id, t.Name, t.DropDeadline }).FirstAsync());

        api.MapGet("/sections", async (RegistrationDb db) =>
        {
            var counts = await db.Enrollments
                .GroupBy(e => new { e.SectionId, e.Status })
                .Select(g => new { g.Key.SectionId, g.Key.Status, Count = g.Count() })
                .ToListAsync();
            int Count(string id, EnrollmentStatus st) => counts.FirstOrDefault(c => c.SectionId == id && c.Status == st)?.Count ?? 0;

            var sections = await db.Sections.Include(s => s.Course).ToListAsync();
            return sections.OrderBy(s => s.Id).Select(s => new
            {
                s.Id, s.CourseCode, s.Course.Title, s.Course.Credits, s.Instructor, s.Days,
                Start = s.Start.ToString("HH:mm"), End = s.End.ToString("HH:mm"), s.Capacity,
                Enrolled = Count(s.Id, EnrollmentStatus.Enrolled),
                SeatsLeft = s.Capacity - Count(s.Id, EnrollmentStatus.Enrolled),
                Waitlisted = Count(s.Id, EnrollmentStatus.Waitlisted),
                Prerequisite = s.Course.PrerequisiteCode,
            });
        });

        api.MapPost("/enrollments", async (SectionRequest req, HttpContext http, RegistrationDb db, RegistrationService svc) =>
        {
            var me = await CurrentUser.GetAsync(http, db);
            if (me is null) return Results.Unauthorized();
            if (me.Role != Role.Student) return Results.Json(new { message = "Not allowed for your role" }, statusCode: 403);
            var result = await svc.EnrollAsync(me.Id, req.SectionId);
            return result.Ok
                ? Results.Json(new { status = result.Status.ToString(), message = result.Message }, statusCode: 201)
                : Results.Json(new { message = result.Message }, statusCode: 409);
        });

        api.MapPost("/waitlist", async (SectionRequest req, HttpContext http, RegistrationDb db, RegistrationService svc) =>
        {
            var me = await CurrentUser.GetAsync(http, db);
            if (me is null) return Results.Unauthorized();
            if (me.Role != Role.Student) return Results.Json(new { message = "Not allowed for your role" }, statusCode: 403);
            var result = await svc.JoinWaitlistAsync(me.Id, req.SectionId);
            return result.Ok
                ? Results.Json(new { status = result.Status.ToString(), position = result.WaitlistPosition, message = result.Message }, statusCode: 201)
                : Results.Json(new { message = result.Message }, statusCode: 409);
        });

        api.MapPost("/enrollments/{sectionId}/drop", async (string sectionId, HttpContext http, RegistrationDb db, RegistrationService svc) =>
        {
            var me = await CurrentUser.GetAsync(http, db);
            if (me is null) return Results.Unauthorized();
            if (me.Role != Role.Student) return Results.Json(new { message = "Not allowed for your role" }, statusCode: 403);
            var result = await svc.DropAsync(me.Id, sectionId);
            return result.Ok
                ? Results.Ok(new { status = result.Status.ToString(), message = result.Message })
                : Results.Json(new { message = result.Message }, statusCode: 409);
        });

        api.MapGet("/students/{id}/schedule", async (string id, HttpContext http, RegistrationDb db) =>
        {
            var me = await CurrentUser.GetAsync(http, db);
            if (me is null) return Results.Unauthorized();

            var student = await db.Users.FirstOrDefaultAsync(u => u.Id == id && u.Role == Role.Student);
            if (student is null) return Results.NotFound();

            var rows = await db.Enrollments.Include(e => e.Section).ThenInclude(s => s.Course)
                .Where(e => e.StudentId == id && e.Status != EnrollmentStatus.Dropped)
                .OrderBy(e => e.Id).ToListAsync();

            var items = new List<object>();
            foreach (var e in rows)
            {
                int? position = null;
                if (e.Status == EnrollmentStatus.Waitlisted)
                    position = await db.Enrollments.CountAsync(w => w.SectionId == e.SectionId
                        && w.Status == EnrollmentStatus.Waitlisted && w.Id <= e.Id);
                items.Add(new
                {
                    e.SectionId, e.Section.CourseCode, e.Section.Course.Title, e.Section.Course.Credits, e.Section.Days,
                    Start = e.Section.Start.ToString("HH:mm"), End = e.Section.End.ToString("HH:mm"),
                    Status = e.Status.ToString(), WaitlistPosition = position,
                });
            }
            var total = rows.Where(e => e.Status == EnrollmentStatus.Enrolled).Sum(e => e.Section.Course.Credits);
            return Results.Ok(new { studentId = student.Id, student.Name, totalCredits = total, items });
        });

        api.MapGet("/me/notices", async (HttpContext http, RegistrationDb db) =>
        {
            var me = await CurrentUser.GetAsync(http, db);
            if (me is null) return Results.Unauthorized();
            var notices = await db.Notices.Where(n => n.StudentId == me.Id).OrderByDescending(n => n.Id)
                .Select(n => new { n.Text, n.AtUtc }).ToListAsync();
            return Results.Ok(notices);
        });

        // Read-only helper for the workshop UI: the signed-in student's own transcript.
        // Added so first-timers can see grades on screen. It only reads, and only your own record.
        api.MapGet("/me/transcript", async (HttpContext http, RegistrationDb db) =>
        {
            var me = await CurrentUser.GetAsync(http, db);
            if (me is null) return Results.Unauthorized();
            if (me.Role != Role.Student) return Results.Ok(Array.Empty<object>());
            var titles = await db.Courses.ToDictionaryAsync(c => c.Code, c => c.Title);
            var rows = await db.CompletedCourses.Where(c => c.StudentId == me.Id).OrderBy(c => c.CourseCode).ToListAsync();
            return Results.Ok(rows.Select(c => new
            {
                c.CourseCode, Title = titles.GetValueOrDefault(c.CourseCode, ""), c.Grade,
            }));
        });

        api.MapGet("/audit", async (HttpContext http, RegistrationDb db) =>
        {
            var me = await CurrentUser.GetAsync(http, db);
            if (me is null) return Results.Unauthorized();
            if (me.Role != Role.Registrar) return Results.Json(new { message = "Not allowed for your role" }, statusCode: 403);
            return Results.Ok(await db.AuditRecords.OrderByDescending(a => a.Id).Take(500).ToListAsync());
        });

        // Workshop tools: move the clock and reset the data. Open to everyone signed in, on purpose.
        api.MapGet("/admin/clock", (WorkshopClock clock) => Results.Ok(new { now = clock.Now }));

        api.MapPut("/admin/clock", (ClockRequest req, WorkshopClock clock) =>
        {
            clock.Set(req.Now);
            return Results.Ok(new { now = clock.Now });
        });

        api.MapPost("/admin/reset", (RegistrationDb db, WorkshopClock clock) =>
        {
            db.Database.EnsureDeleted();
            db.Database.EnsureCreated();
            Seed.Load(db);
            clock.Reset();
            return Results.Ok(new { message = "Data reset to the workshop seed", now = clock.Now });
        });
    }
}
