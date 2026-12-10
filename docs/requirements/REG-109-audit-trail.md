# REG-109 Audit trail

**Story.** As the registrar, I want every registration change recorded.

## Acceptance criteria

1. Every enroll, drop, refusal and waitlist promotion writes one audit record: who, action, section, outcome, time (UTC).
2. The audit record holds the student ID only: no name, email or date of birth.

## Notes

- Term: Fall 2026 (FA26). Campus time zone: US Eastern.
- Test data: see docs/test-data.md.
