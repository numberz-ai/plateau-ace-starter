# REG-105 Credit limit

**Story.** As the registrar, I want a credit limit of 18 per term.

## Acceptance criteria

1. Only sections with status Enrolled count. Waitlisted and Dropped sections do not.
2. Given I hold 16 credits, when I enroll in a 3-credit section, then I am refused with "Credit limit 18 reached".

## Notes

- Term: Fall 2026 (FA26). Campus time zone: US Eastern.
- Test data: see docs/test-data.md.
