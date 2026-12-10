# Plateau University Registration: all requirements in one place

Read this first, for 10 minutes. It is everything the app should do.

## What this exercise is about

You will use Claude Code inside VS Code to do a normal piece of team work, start to finish, in one hour:
testers find bugs against these requirements and log them from the app; developers fix the bugs they log,
test first, and answer a short quiz on the code Claude wrote; each team lead builds one new feature.
The point is the way of working: requirement, test, change, review, merge. Claude helps; people decide and are accountable.

## How to read this document

| Part | Stories | State in the app | Who |
|---|---|---|---|
| A. Built: test these | REG-101 to REG-106 | Built. Some of it does not match the requirement: find where | Testers and developers |
| B. New features: build one | REG-107 to REG-110 | Not built yet | One feature per team lead |
| C. Test data | | Seeded; Workshop tools > Reset puts it back | Everyone |

Rules that apply everywhere: term Fall 2026 (FA26); campus time zone US Eastern; the credit limit is 18.

---

## A. Built: test these

### REG-101 Browse sections

**Story.** As a student, I want to see the open sections for the term, so that I can plan my schedule.

#### Acceptance criteria

1. Each section shows course code, title, credits, instructor, days, start and end time, and seats left.
2. Seats left = capacity minus students with status Enrolled.

#### Notes

- Term: Fall 2026 (FA26). Campus time zone: US Eastern.
- Test data: see docs/test-data.md.

---

### REG-102 Enroll in a section

**Story.** As a student, I want to enroll in a section that has a free seat.

#### Acceptance criteria

1. Given capacity 30 and 29 enrolled, when I enroll, then I am Enrolled and seats left shows 0.
2. Given capacity 30 and 30 enrolled, when I enroll, then I am refused with "Section is full" and offered the waitlist.
3. On the Sections page, a section with no seats left offers Join waitlist and does not offer Enroll. The API still refuses an enrollment in a full section, whatever the page offers (criterion 2).

#### Notes

- Term: Fall 2026 (FA26). Campus time zone: US Eastern.
- Test data: see docs/test-data.md.

---

### REG-103 Prerequisites

**Story.** As the registrar, I want prerequisites enforced, so that students are ready for the course.

#### Acceptance criteria

1. Given CS 201 needs CS 101 with grade C or better, and I earned a C-, when I enroll in CS 201, then I am refused and the message names CS 101.
2. Given I earned a C or better, then the enrollment goes ahead.

#### Notes

- Term: Fall 2026 (FA26). Campus time zone: US Eastern.
- Test data: see docs/test-data.md.

---

### REG-104 Time conflicts

**Story.** As a student, I must not be enrolled in two sections that meet at the same time.

#### Acceptance criteria

1. Given I hold MWF 10:00-10:50, when I enroll in MW 10:30-11:45, then I am refused and the message names the clashing section.
2. Given I hold MWF 10:00-10:50, when I enroll in MWF 10:50-11:40, then the enrollment goes ahead (end time = next start time is allowed).
3. Sections on different days never conflict.

#### Notes

- Term: Fall 2026 (FA26). Campus time zone: US Eastern.
- Test data: see docs/test-data.md.

---

### REG-105 Credit limit

**Story.** As the registrar, I want a credit limit of 18 per term.

#### Acceptance criteria

1. Only sections with status Enrolled count. Waitlisted and Dropped sections do not.
2. Given I hold 16 credits, when I enroll in a 3-credit section, then I am refused with "Credit limit 18 reached".

#### Notes

- Term: Fall 2026 (FA26). Campus time zone: US Eastern.
- Test data: see docs/test-data.md.

---

### REG-106 Drop a section

**Story.** As a student, I want to drop a section up to the drop deadline.

#### Acceptance criteria

1. The deadline is inclusive: a drop is allowed until 23:59:59 campus time (US Eastern) on the deadline date.
2. Given the deadline was yesterday, when I drop, then I am refused with "Drop deadline has passed".

#### Notes

- Term: Fall 2026 (FA26). Campus time zone: US Eastern.
- Test data: see docs/test-data.md.

---


## B. New features: each team lead builds one

| Feature | Story | Size with Claude | Where it shows in the app |
|---|---|---|---|
| F1 | REG-108 My schedule privacy (the schedule is built; hiding other students' schedules is not) | Small, about 15 minutes | Student schedules, the API's schedule call |
| F2 | REG-109 Audit trail for drops and refusals | Medium, about 20 minutes | Audit page (sign in as R01) |
| F3 | REG-107 Waitlist promotion (joining the waitlist is built; promotion after a drop is not) | Medium, about 25 minutes | Drop a seat, watch the waitlist |
| F4 | REG-110 Credit overload request | Larger, about 30 minutes | New screens for the student and the advisor |

### REG-108 My schedule

**Story.** As a student, I want to see my own schedule, and nobody else's.

#### Acceptance criteria

1. A student sees only their own schedule. Asking for another student's schedule returns 404.
2. The registrar can see any student's schedule.

#### Notes

- Term: Fall 2026 (FA26). Campus time zone: US Eastern.
- Test data: see docs/test-data.md.

---

### REG-109 Audit trail

**Story.** As the registrar, I want every registration change recorded.

#### Acceptance criteria

1. Every enroll, drop, refusal and waitlist promotion writes one audit record: who, action, section, outcome, time (UTC).
2. The audit record holds the student ID only: no name, email or date of birth.

#### Notes

- Term: Fall 2026 (FA26). Campus time zone: US Eastern.
- Test data: see docs/test-data.md.

---

### REG-107 Waitlist

**Story.** As a student, I want to join a waitlist for a full section and be enrolled when a seat frees.

#### Acceptance criteria

1. The waitlist is first come, first served.
2. When an Enrolled student drops, the first waitlisted student who still passes REG-103 to REG-105 is enrolled automatically and sees a notice on their next page load.
3. A waitlisted student who now fails a rule is skipped and keeps their place.

#### Notes

- Term: Fall 2026 (FA26). Campus time zone: US Eastern.
- Test data: see docs/test-data.md.

---


### REG-110 Credit overload request

**Story.** As a student, I want to ask my advisor to let me take up to 21 credits this term.

#### Acceptance criteria

1. A student can submit one overload request per term, for 19, 20 or 21 credits, with a reason (required, up to 500 characters).
2. While the request is pending, enrolling past 18 credits is refused with "Overload request pending advisor approval".
3. The student's advisor sees pending requests and can approve or deny, with a comment. Only that advisor can decide.
4. An approved request raises the limit for that term only, to the approved number. A denied request leaves it at 18.
5. Submitting, approving and denying each write an audit record (REG-109).
6. The student sees the status of their request on My schedule.

#### API (agreed with the front end; keep these paths and shapes)

| Method and path | Who | Success | Errors |
|---|---|---|---|
| `POST /api/overload-requests` `{ "credits": 21, "reason": "..." }` | student | `201 { id, studentId, credits, reason, status: "Pending" }` | `400 { message }` bad credits or reason; `409 { message }` already requested this term |
| `GET /api/overload-requests/mine` | student | `200 [ { id, credits, status, advisorComment, ... } ]` newest first | |
| `GET /api/advisor/overload-requests` | advisor | `200 [ ... ]` pending requests of their own students | `403` not an advisor |
| `POST /api/overload-requests/{id}/decision` `{ "approve": true, "comment": "..." }` | the student's advisor | `200 { id, status: "Approved" or "Denied", ... }` | `403` not this student's advisor; `404` no such request; `409` already decided |

Test data: S1005 holds 16 credits and is advised by A01. ECON101-01 (3 credits) and MUS100-01 (1 credit) are open.

---

## C. Test data

Every name and record is made up. **Workshop tools → Reset** (or `POST /api/admin/reset`) restores exactly this data and the clock.

- **Term:** Fall 2026 (`FA26`). Drop deadline **2026-09-18**, campus time US Eastern.
- **Clock:** the app starts at **2026-09-10 10:00 Eastern**. Move it under Workshop tools or with `PUT /api/admin/clock`.

#### Users

| Id | Who |
|---|---|
| S1001–S1040 | Students. Odd numbers advised by A01, even numbers by A02 |
| A01, A02 | Advisors |
| R01 | Registrar's Office |

#### Students worth knowing

| Student | Holds (Enrolled unless marked) | Transcript |
|---|---|---|
| S1001 | ENG101-01, MATH101-01 (7 credits) | none |
| S1002 | waitlisted ART105-01 | CS101 A, MATH101 B+ |
| S1003 | BIO110-02; waitlisted ART105-01 | none |
| S1004 | PSY101-01, MATH101-01, ENG101-02, HIST110-02, ART105-02 (15 credits); BIO110-01 Dropped | CS101 B-, MATH101 A- |
| S1005 | CS101-02, MATH101-02, CHEM110-01, PSY101-02, ART105-02 (16 credits) | none |
| S1007 | none | CS101 C-, MATH101 B |
| S1008 | none | CS101 B, MATH101 C |
| S1009 | none | CS101 F |
| S1010–S1039 | ART105-01; S1011–S1039 also MUS100-01 | none |
| S1040 | waitlisted ART105-01 | none |

#### Sections worth knowing

| Section | Meets | Capacity | Seeded |
|---|---|---|---|
| ART105-01 | TR 14:00–15:15 | 30 | 30 enrolled (full). Waitlist in order: S1003, S1040, S1002 |
| MUS100-01 | MWF 16:00–16:50 | 30 | 29 enrolled (1 seat left) |
| ENG101-01 / ENG101-03 | MWF 10:00–10:50 | 25 | |
| HIST110-01 | MW 10:30–11:45 | 30 | |
| PSY101-01 | MWF 10:50–11:40 | 30 | |
| CS201-01 | MWF 11:00–11:50 | 30 | Needs CS101 |

The full list is on the Sections page and at `GET /api/sections`.
