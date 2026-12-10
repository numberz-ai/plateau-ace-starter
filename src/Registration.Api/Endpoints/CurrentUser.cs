using Registration.Api.Data;
using Registration.Api.Domain;

namespace Registration.Api.Endpoints;

/// <summary>
/// Workshop sign-in: the web app sends the chosen user's id in the X-User-Id header.
/// There are no passwords. Every endpoint still decides what that user may do.
/// </summary>
public static class CurrentUser
{
    public const string Header = "X-User-Id";

    public static async Task<AppUser?> GetAsync(HttpContext http, RegistrationDb db)
    {
        var id = http.Request.Headers[Header].ToString();
        if (string.IsNullOrWhiteSpace(id))
            return null;
        return await db.Users.FindAsync(id.Trim());
    }
}
