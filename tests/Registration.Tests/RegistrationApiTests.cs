using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace Registration.Tests;

public class RegistrationApiTests
{
    private TestApp _app = null!;

    [SetUp]
    public void Start() => _app = new TestApp();

    [TearDown]
    public void Stop() => _app.Dispose();

    private async Task<JsonElement> Section(string id)
    {
        var sections = await _app.Anonymous().GetFromJsonAsync<JsonElement>("/api/sections");
        return sections.EnumerateArray().Single(s => s.GetProperty("id").GetString() == id);
    }

    [Test]
    public async Task Sections_list_shows_the_term()
    {
        var sections = await _app.Anonymous().GetFromJsonAsync<JsonElement>("/api/sections");
        Assert.That(sections.GetArrayLength(), Is.EqualTo(25));
    }

    [Test]
    public async Task Student_can_enroll_in_an_open_section()
    {
        var response = await _app.As("S1001").Enroll("CS101-01");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Created));
        Assert.That((await Section("CS101-01")).GetProperty("seatsLeft").GetInt32(), Is.EqualTo(34));
    }

    [Test]
    public async Task Enrolling_twice_is_refused()
    {
        var s1001 = _app.As("S1001");
        await s1001.Enroll("CS101-01");
        var second = await s1001.Enroll("CS101-01");

        Assert.That(second.StatusCode, Is.EqualTo(HttpStatusCode.Conflict));
    }

    [Test]
    public async Task Missing_prerequisite_is_refused()
    {
        var response = await _app.As("S1001").Enroll("CS201-01");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Conflict));
        Assert.That((await TestApp.Json(response)).GetProperty("message").GetString(), Does.Contain("CS101"));
    }

    [Test]
    public async Task Credit_limit_is_enforced()
    {
        var response = await _app.As("S1005").Enroll("ECON101-01");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Conflict));
        Assert.That((await TestApp.Json(response)).GetProperty("message").GetString(), Does.Contain("Credit limit 18"));
    }

    [Test]
    public async Task Student_can_drop_before_the_deadline()
    {
        var s1001 = _app.As("S1001");
        var response = await s1001.Drop("ENG101-01");
        var schedule = await s1001.GetFromJsonAsync<JsonElement>("/api/students/S1001/schedule");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.OK));
        Assert.That(schedule.GetProperty("totalCredits").GetInt32(), Is.EqualTo(4));
    }

    [Test]
    public async Task Student_can_join_the_waitlist_for_a_full_section()
    {
        var response = await _app.As("S1001").Waitlist("ART105-01");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Created));
        Assert.That((await TestApp.Json(response)).GetProperty("position").GetInt32(), Is.EqualTo(4));
    }

    [Test]
    public async Task Waitlist_is_refused_when_seats_are_free()
    {
        var response = await _app.As("S1001").Waitlist("CS101-01");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Conflict));
    }

    [Test]
    public async Task Student_sees_own_schedule()
    {
        var schedule = await _app.As("S1001").GetFromJsonAsync<JsonElement>("/api/students/S1001/schedule");

        Assert.That(schedule.GetProperty("totalCredits").GetInt32(), Is.EqualTo(7));
        Assert.That(schedule.GetProperty("items").GetArrayLength(), Is.EqualTo(2));
    }

    [Test]
    public async Task Enrollment_is_audited()
    {
        await _app.As("S1001").Enroll("CS101-01");
        var audit = await _app.As("R01").GetFromJsonAsync<JsonElement>("/api/audit");

        Assert.That(audit.EnumerateArray().Any(a =>
            a.GetProperty("actorId").GetString() == "S1001" && a.GetProperty("action").GetString() == "Enroll"), Is.True);
    }

    [Test]
    public async Task Requests_without_a_user_are_refused()
    {
        var response = await _app.Anonymous().Enroll("CS101-01");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Unauthorized));
    }

    [Test]
    public async Task Advisors_cannot_enroll()
    {
        var response = await _app.As("A01").Enroll("CS101-01");

        Assert.That(response.StatusCode, Is.EqualTo(HttpStatusCode.Forbidden));
    }

    [Test]
    public async Task Reset_restores_the_seed()
    {
        await _app.As("S1001").Enroll("CS101-01");
        await _app.Anonymous().PostAsync("/api/admin/reset", null);

        Assert.That((await Section("CS101-01")).GetProperty("seatsLeft").GetInt32(), Is.EqualTo(35));
    }
}
