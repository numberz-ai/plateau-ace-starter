using Registration.Api.Data;
using Registration.Api.Domain;

namespace Registration.Api.Services;

/// <summary>Writes REG-109 audit records. The caller saves the change in the same unit of work.</summary>
public class AuditLog(RegistrationDb db, IClock clock)
{
    public void Write(string actorId, string action, string sectionId, string outcome) =>
        db.AuditRecords.Add(new AuditRecord
        {
            AtUtc = clock.Now.UtcDateTime, ActorId = actorId, Action = action, SectionId = sectionId, Outcome = outcome,
        });
}
