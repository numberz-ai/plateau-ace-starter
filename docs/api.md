# API

Base URL on your laptop: `http://localhost:5080`. Swagger UI: `http://localhost:5080/swagger`.

Sign-in for the workshop: send the user's id in the `X-User-Id` header. No header → `401`. Wrong role → `403`.
Refusals return `409` with `{ "message": "..." }`.

| Method and path | Who | Success |
|---|---|---|
| `GET /api/users` | anyone | list of users for the sign-in screen |
| `GET /api/me` | signed in | the current user |
| `GET /api/terms/current` | anyone | term and drop deadline |
| `GET /api/sections` | anyone | sections with seats left and waitlist count |
| `POST /api/enrollments` `{ "sectionId": "CS101-01" }` | student | `201 { status: "Enrolled", message }` |
| `POST /api/waitlist` `{ "sectionId": "ART105-01" }` | student | `201 { status: "Waitlisted", position, message }` |
| `POST /api/enrollments/{sectionId}/drop` | student | `200 { status: "Dropped", message }` |
| `GET /api/students/{id}/schedule` | see REG-108 | `200 { studentId, name, totalCredits, items[] }` |
| `GET /api/me/notices` | student | notices, newest first |
| `GET /api/audit` | registrar | audit records, newest first |
| `GET /api/admin/clock`, `PUT /api/admin/clock` `{ "now": "2026-09-18T20:00:00-04:00" }` | anyone (workshop tool) | the app's clock |
| `POST /api/admin/reset` | anyone (workshop tool) | data and clock back to the seed |

Keep these paths and shapes when you change the code: the grading tests call them.
