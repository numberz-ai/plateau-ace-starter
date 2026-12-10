# REG-104 Time conflicts

**Story.** As a student, I must not be enrolled in two sections that meet at the same time.

## Acceptance criteria

1. Given I hold MWF 10:00-10:50, when I enroll in MW 10:30-11:45, then I am refused and the message names the clashing section.
2. Given I hold MWF 10:00-10:50, when I enroll in MWF 10:50-11:40, then the enrollment goes ahead (end time = next start time is allowed).
3. Sections on different days never conflict.

## Notes

- Term: Fall 2026 (FA26). Campus time zone: US Eastern.
- Test data: see docs/test-data.md.
