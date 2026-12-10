# Plateau University · Course Registration

Workshop starter. Clone it, or fork it with `gh repo fork --remote` if you want to push branches and open pull requests. Nobody pushes to this repository directly; pull requests stay inside your own fork.

The app for the Plateau ACE hands-on workshop. Students browse sections, enroll, join waitlists and drop.
Advisors and the registrar see what they are allowed to see.

**The requirements in `docs/requirements` are correct. Where the app disagrees with them, the app is wrong.**

## Run it

You need the .NET 10 SDK, Node 22 or 24 LTS, and Git. See the Participant Guide for the full list.

```bash
bash check-prereqs.sh             # Mac: laptop check, reads only (Windows: .\check-prereqs.ps1)
dotnet test                       # API and rule tests
./run.sh                          # Mac: API on :5080, web on :4200
.\run.ps1                         # Windows
```

Open http://localhost:4200 and pick a test user. The API's Swagger page is http://localhost:5080/swagger.

Browser tests (Playwright):

```bash
cd src/Registration.Web
npx playwright install chromium   # once
npm run e2e
```

The database is a SQLite file, `src/Registration.Api/registration.db`, created and seeded on first run.
Reset it any time from **Workshop tools** or `POST /api/admin/reset`. After you change the data model,
reset (or delete the file) so the tables are created again.

## Layout

| Folder | What |
|---|---|
| `src/Registration.Api` | ASP.NET Core API (.NET 10), EF Core. `Services/` holds the registration rules |
| `src/Registration.Web` | Angular front end. Browser tests in `e2e/` |
| `tests/Registration.Tests` | NUnit rule and API tests |
| `docs/requirements` | REG-101 to REG-109, the stories and acceptance criteria |
| `docs/REQUIREMENTS.md`, `docs/ACE-Requirements-All-in-One.pdf` | All the requirements in one document (the PDF is built from the Markdown) |
| `docs/test-data.md` | The seeded users, sections and transcripts |
| `docs/api.md` | API paths and shapes. Keep them: grading calls them |
| `docs/regression` | Testers' regression cases |
| `evidence` | Each person's exported Claude session and screenshots |

## Ground rules

- Every change starts from a GitHub issue or a REG story, on a branch, through a pull request.
- Write a failing test before you fix anything.
- Synthetic data only. No passwords, tokens or real personal data anywhere.
- If it isn't on GitHub, it didn't happen.
- Three bugs are planted on purpose, and the tests pass until you write the failing one. Finding them is the exercise.
