namespace Registration.Api.Services;

public interface IClock
{
    DateTimeOffset Now { get; }
}

/// <summary>
/// The app's idea of "now". It starts at Workshop:Now from configuration so that
/// deadline behaviour is the same on every laptop, and can be moved with PUT /api/admin/clock.
/// </summary>
public class WorkshopClock : IClock
{
    private DateTimeOffset _now;

    public WorkshopClock(IConfiguration config)
    {
        var configured = config["Workshop:Now"];
        Default = string.IsNullOrWhiteSpace(configured) ? DateTimeOffset.Now : DateTimeOffset.Parse(configured);
        _now = Default;
    }

    public DateTimeOffset Default { get; }

    public DateTimeOffset Now => _now;

    public void Set(DateTimeOffset now) => _now = now;

    public void Reset() => _now = Default;
}
