# Test data (synthetic)

Every name and record is made up. **Workshop tools → Reset** (or `POST /api/admin/reset`) restores exactly this data and the clock.

- **Term:** Fall 2026 (`FA26`). Drop deadline **2026-09-18**, campus time US Eastern.
- **Clock:** the app starts at **2026-09-10 10:00 Eastern**. Move it under Workshop tools or with `PUT /api/admin/clock`.

## Users

| Id | Who |
|---|---|
| S1001–S1040 | Students. Odd numbers advised by A01, even numbers by A02 |
| A01, A02 | Advisors |
| R01 | Registrar's Office |

## Students worth knowing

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

## Sections worth knowing

| Section | Meets | Capacity | Seeded |
|---|---|---|---|
| ART105-01 | TR 14:00–15:15 | 30 | 30 enrolled (full). Waitlist in order: S1003, S1040, S1002 |
| MUS100-01 | MWF 16:00–16:50 | 30 | 29 enrolled (1 seat left) |
| ENG101-01 / ENG101-03 | MWF 10:00–10:50 | 25 | |
| HIST110-01 | MW 10:30–11:45 | 30 | |
| PSY101-01 | MWF 10:50–11:40 | 30 | |
| CS201-01 | MWF 11:00–11:50 | 30 | Needs CS101 |

The full list is on the Sections page and at `GET /api/sections`.
