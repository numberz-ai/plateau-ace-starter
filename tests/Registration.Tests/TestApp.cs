using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;

namespace Registration.Tests;

/// <summary>
/// Starts the real API in memory with its own throwaway SQLite file, seeded with the workshop data.
/// </summary>
public sealed class TestApp : IDisposable
{
    private readonly string _dbPath = Path.Combine(Path.GetTempPath(), $"reg-test-{Guid.NewGuid():N}.db");
    private readonly WebApplicationFactory<Program> _factory;

    public TestApp()
    {
        _factory = new WebApplicationFactory<Program>().WithWebHostBuilder(b =>
        {
            b.UseSetting("ConnectionStrings:Registration", $"Data Source={_dbPath};Pooling=False");
            b.UseSetting("Workshop:Now", "2026-09-10T10:00:00-04:00");
        });
    }

    public HttpClient As(string userId)
    {
        var client = _factory.CreateClient();
        client.DefaultRequestHeaders.Add("X-User-Id", userId);
        return client;
    }

    public HttpClient Anonymous() => _factory.CreateClient();

    public static async Task<JsonElement> Json(HttpResponseMessage response) =>
        await response.Content.ReadFromJsonAsync<JsonElement>();

    public void Dispose()
    {
        _factory.Dispose();
        try { File.Delete(_dbPath); } catch (IOException) { }
    }
}

public static class HttpClientExtensions
{
    public static Task<HttpResponseMessage> Enroll(this HttpClient c, string sectionId) =>
        c.PostAsJsonAsync("/api/enrollments", new { sectionId });

    public static Task<HttpResponseMessage> Waitlist(this HttpClient c, string sectionId) =>
        c.PostAsJsonAsync("/api/waitlist", new { sectionId });

    public static Task<HttpResponseMessage> Drop(this HttpClient c, string sectionId) =>
        c.PostAsync($"/api/enrollments/{sectionId}/drop", null);

    public static Task<HttpResponseMessage> SetClock(this HttpClient c, string now) =>
        c.PutAsJsonAsync("/api/admin/clock", new { now });
}
