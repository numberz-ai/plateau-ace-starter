# qa/ : the team's regression tests and results (this is source code: review and merge it)

| File | Written by | What it holds |
|---|---|---|
| `regression-cases.json` | QA plugin, then edited by testers | One entry per test case: id, story, title, testData, steps, expected |
| `results.json` | The QA page in the app | Pass or Fail, the comment, and the bug and PR made for a failure |
| `plugin-results.json` | QA plugin (regression run) | What the plugin found for each case, to compare with the testers |
| `bugs/BUG-<id>.md` | The Create bug button | The bug as a file, on the bug's own branch |
| `quiz/BUG-<id>.json` | Developer plugin | Two questions about the fix, answered on the Quiz page |
| `quiz-results.json` | The Quiz page | Each developer's score |

`results.json` and `plugin-results.json` are git-ignored. **Workshop tools > Reset** clears them and removes the `bugs/BUG-*.md` files, so every run starts clean. The cases stay.

## Connect the QA page to Azure DevOps (once per laptop)

1. In Azure DevOps: your picture (top right) > Personal access tokens > New token.
   Scopes: **Work Items: Read & write** and **Code: Read & write**. Expiry: 7 days.
2. Make the file `.qa/ado.local.json` at the project root (the `.qa` folder is ignored by Git, so the token is never committed):

```json
{
  "orgUrl": "https://dev.azure.com/<organization>",
  "project": "<project>",
  "repository": "<repository>",
  "baseBranch": "master",
  "workItemType": "Bug",
  "pat": "<your token>"
}
```

`workItemType` is `Bug` for projects on the Agile, Scrum or CMMI process. A project on the Basic process has no Bug type: use `Issue`.

3. Restart the app. The QA page shows **Azure DevOps: connected**.

Without this file the page still works: Create bug saves `qa/bugs/BUG-<case id>.md`, for example `qa/bugs/BUG-RT-03.md`, with no work item, branch or PR.
