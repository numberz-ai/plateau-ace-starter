# REG-102 Enroll in a section

**Story.** As a student, I want to enroll in a section that has a free seat.

## Acceptance criteria

1. Given capacity 30 and 29 enrolled, when I enroll, then I am Enrolled and seats left shows 0.
2. Given capacity 30 and 30 enrolled, when I enroll, then I am refused with "Section is full" and offered the waitlist.
3. On the Sections page, a section with no seats left offers Join waitlist and does not offer Enroll. The API still refuses an enrollment in a full section, whatever the page offers (criterion 2).

## Notes

- Term: Fall 2026 (FA26). Campus time zone: US Eastern.
- Test data: see docs/test-data.md.
