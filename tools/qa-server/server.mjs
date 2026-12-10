// QA helper for the ACE workshop. Runs on http://localhost:5090; the web app reaches it at /qa-api (the page itself is /qa).
// - Test cases come from qa/regression-cases.json (written by the QA plugin, committed like code).
// - Pass / Fail results go to qa/results.json.
// - "Create bug" makes an Azure DevOps Bug, a branch from master holding qa/bugs/BUG-<id>.md, and a draft PR.
// - Quiz questions come from qa/quiz/*.json (written by the developer plugin); answers go to qa/quiz-results.json.
// No packages needed: Node 20 or later.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const QA = path.join(ROOT, 'qa');
const PORT = Number(process.env.QA_PORT || 5090);
const f = (...p) => path.join(QA, ...p);

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}
function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
}

// ---------- Azure DevOps settings: environment first, then .qa/ado.local.json (never committed) ----------
function adoConfig() {
  const file = readJson(path.join(ROOT, '.qa', 'ado.local.json'), {});
  const c = {
    orgUrl: (process.env.ADO_ORG_URL || file.orgUrl || '').replace(/\/+$/, ''),
    project: process.env.ADO_PROJECT || file.project || '',
    repository: process.env.ADO_REPO || file.repository || '',
    baseBranch: process.env.ADO_BASE_BRANCH || file.baseBranch || 'master',
    // "Bug" in the Agile, Scrum and CMMI processes; the Basic process calls it "Issue".
    workItemType: process.env.ADO_WORK_ITEM_TYPE || file.workItemType || 'Bug',
    pat: process.env.ADO_PAT || file.pat || '',
  };
  c.ready = Boolean(c.orgUrl && c.project && c.repository && c.pat);
  return c;
}

async function ado(c, method, apiPath, body, contentType = 'application/json') {
  const url = `${c.orgUrl}/${encodeURIComponent(c.project)}/_apis/${apiPath}${apiPath.includes('?') ? '&' : '?'}api-version=7.1`;
  const res = await fetch(url, {
    method,
    headers: {
      Authorization: 'Basic ' + Buffer.from(':' + c.pat).toString('base64'),
      'Content-Type': contentType,
      Accept: 'application/json',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let data; try { data = JSON.parse(text); } catch { data = { raw: text.slice(0, 300) }; }
  if (!res.ok) {
    const why = data.message || data.raw || res.statusText;
    throw new Error(`Azure DevOps said ${res.status} on ${method} ${apiPath.split('?')[0]}: ${why}`);
  }
  return data;
}

const esc = s => String(s ?? '').replace(/[&<>]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[ch]));
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

function bugMarkdown(id, kase, comment, tester) {
  return [
    `# Bug ${id}: ${kase.title}`, '',
    `- Regression case: ${kase.id}`, `- Requirement: ${kase.story}`, `- Found by: ${tester}`, '',
    '## Test data', kase.testData || '', '',
    '## Steps', ...(kase.steps || []).map((s, i) => `${i + 1}. ${s}`), '',
    '## Expected', kase.expected || '', '',
    '## What happened (tester comment)', comment || '', '',
    '## For the developer', 'Write a failing test for this first, then fix the code, then run dotnet test.', '',
  ].join('\n');
}

async function createBug({ caseId, comment, tester }) {
  const cases = readJson(f('regression-cases.json'), []);
  const kase = cases.find(k => k.id === caseId);
  if (!kase) throw new Error(`No regression case ${caseId} in qa/regression-cases.json`);
  const c = adoConfig();
  const results = readJson(f('results.json'), {});

  if (!c.ready) {
    // Local mode: no Azure DevOps settings. Write the bug file so the exercise can still go on.
    // Named after the case (BUG-RT-03.md), so bugs on different branches never share a file name.
    const id = kase.id;
    writeText(f('bugs', `BUG-${id}.md`), bugMarkdown(id, kase, comment, tester));
    const bug = { mode: 'local', bugId: id, file: `qa/bugs/BUG-${id}.md`,
      note: 'Saved as a file. Connect Azure DevOps (qa/README.md) to make a work item, branch and PR instead.' };
    results[caseId] = { ...(results[caseId] || {}), bug };
    writeJson(f('results.json'), results);
    return bug;
  }

  // 1. Where master is now
  const refs = await ado(c, 'GET', `git/repositories/${encodeURIComponent(c.repository)}/refs?filter=heads/${encodeURIComponent(c.baseBranch)}`);
  const base = (refs.value || []).find(r => r.name === `refs/heads/${c.baseBranch}`);
  if (!base) throw new Error(`Branch ${c.baseBranch} not found in ${c.repository}`);

  // 2. The Bug work item
  const repro = `<p><b>Case:</b> ${esc(kase.id)} (${esc(kase.story)})</p><p><b>Test data:</b> ${esc(kase.testData)}</p>` +
    `<ol>${(kase.steps || []).map(s => `<li>${esc(s)}</li>`).join('')}</ol>` +
    `<p><b>Expected:</b> ${esc(kase.expected)}</p><p><b>Tester comment:</b> ${esc(comment)}</p><p>Found by ${esc(tester)}</p>`;
  const wi = await ado(c, 'POST', `wit/workitems/$${encodeURIComponent(c.workItemType)}`, [
    { op: 'add', path: '/fields/System.Title', value: `${kase.id} ${kase.title}` },
    { op: 'add', path: c.workItemType === 'Bug' ? '/fields/Microsoft.VSTS.TCM.ReproSteps' : '/fields/System.Description', value: repro },
    { op: 'add', path: '/fields/System.Tags', value: `ACE; ${kase.story}; ${kase.id}` },
  ], 'application/json-patch+json');

  // 3. A branch from master that carries the bug file (one push creates both)
  const branch = `bug/${wi.id}-${slug(kase.title)}`;
  await ado(c, 'POST', `git/repositories/${encodeURIComponent(c.repository)}/pushes`, {
    refUpdates: [{ name: `refs/heads/${branch}`, oldObjectId: base.objectId }],
    commits: [{
      comment: `Bug ${wi.id}: record failing case ${kase.id}`,
      changes: [{ changeType: 'add', item: { path: `/qa/bugs/BUG-${wi.id}.md` },
        newContent: { content: bugMarkdown(wi.id, kase, comment, tester), contentType: 'rawtext' } }],
    }],
  });

  // 4. A draft pull request linked to the bug
  const pr = await ado(c, 'POST', `git/repositories/${encodeURIComponent(c.repository)}/pullrequests`, {
    sourceRefName: `refs/heads/${branch}`,
    targetRefName: `refs/heads/${c.baseBranch}`,
    title: `Fix bug ${wi.id}: ${kase.title}`,
    description: `Fixes AB#${wi.id}. Case ${kase.id} (${kase.story}).\n\nBefore you complete this PR:\n- a failing test was written first, and now passes\n- dotnet test passes\n- the quiz for bug ${wi.id} is answered in the app\n- a reviewer approved`,
    isDraft: true,
    workItemRefs: [{ id: String(wi.id) }],
  });

  const web = `${c.orgUrl}/${encodeURIComponent(c.project)}`;
  const bug = { mode: 'ado', bugId: wi.id, bugUrl: `${web}/_workitems/edit/${wi.id}`, branch,
    prId: pr.pullRequestId, prUrl: `${web}/_git/${encodeURIComponent(c.repository)}/pullrequest/${pr.pullRequestId}` };
  results[caseId] = { ...(results[caseId] || {}), bug };
  writeJson(f('results.json'), results);
  return bug;
}

function writeText(file, text) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); }

// ---------- quiz ----------
function quizFiles() {
  if (!fs.existsSync(f('quiz'))) return [];
  return fs.readdirSync(f('quiz')).filter(x => x.endsWith('.json')).map(x => ({ file: x, data: readJson(f('quiz', x), null) })).filter(x => x.data);
}

// ---------- HTTP ----------
const routes = {
  'GET /qa-api/status': () => { const c = adoConfig(); return { mode: c.ready ? 'ado' : 'local', orgUrl: c.orgUrl, project: c.project, repository: c.repository, baseBranch: c.baseBranch, workItemType: c.workItemType }; },
  'GET /qa-api/cases': () => {
    const cases = readJson(f('regression-cases.json'), []);
    const results = readJson(f('results.json'), {});
    const plugin = readJson(f('plugin-results.json'), {});
    return cases.map(k => ({ ...k, result: results[k.id] || null, plugin: plugin[k.id] || null }));
  },
  'POST /qa-api/cases': (b) => {
    for (const k of ['story', 'title', 'expected']) if (!b[k]) throw Object.assign(new Error(`${k} is required`), { code: 400 });
    const cases = readJson(f('regression-cases.json'), []);
    const n = cases.filter(k => /^RT-M\d+$/.test(k.id)).length + 1;
    const kase = { id: `RT-M${n}`, story: b.story, title: b.title, testData: b.testData || '',
      steps: String(b.steps || '').split('\n').map(x => x.trim()).filter(Boolean), expected: b.expected, addedBy: b.tester || '' };
    cases.push(kase);
    writeJson(f('regression-cases.json'), cases);
    return kase;
  },
  'POST /qa-api/reset': () => {
    // Workshop reset: forget every result and every saved bug file. The cases themselves stay.
    for (const n of ['results.json', 'plugin-results.json']) fs.rmSync(f(n), { force: true });
    const dir = f('bugs');
    const gone = fs.existsSync(dir) ? fs.readdirSync(dir).filter(n => /^BUG-.+\.md$/.test(n)) : [];
    for (const n of gone) fs.rmSync(path.join(dir, n), { force: true });
    return { message: `QA results cleared, ${gone.length} bug file(s) removed` };
  },
  'POST /qa-api/results': (b) => {
    if (!b.caseId || !['Pass', 'Fail'].includes(b.status)) throw Object.assign(new Error('caseId and status Pass or Fail are required'), { code: 400 });
    const results = readJson(f('results.json'), {});
    results[b.caseId] = { ...(results[b.caseId] || {}), status: b.status, comment: b.comment || '', tester: b.tester || '', at: new Date().toISOString() };
    writeJson(f('results.json'), results);
    return results[b.caseId];
  },
  'POST /qa-api/bugs': (b) => {
    if (!b.caseId) throw Object.assign(new Error('caseId is required'), { code: 400 });
    if (!b.comment) throw Object.assign(new Error('Write a comment first: what happened?'), { code: 400 });
    return createBug(b);
  },
  'GET /qa-api/quiz': () => quizFiles().map(({ data }) => ({
    bugId: data.bugId, title: data.title, author: data.author || '',
    questions: (data.questions || []).map(q => ({ q: q.q, options: q.options })),
  })),
  'POST /qa-api/quiz/answer': (b) => {
    const quiz = quizFiles().map(x => x.data).find(d => String(d.bugId) === String(b.bugId));
    if (!quiz) throw Object.assign(new Error(`No quiz for bug ${b.bugId}`), { code: 404 });
    const marks = (quiz.questions || []).map((q, i) => ({ q: q.q, chosen: b.answers?.[i], correct: q.answer, ok: b.answers?.[i] === q.answer, why: q.why || '' }));
    const score = marks.filter(m => m.ok).length;
    const all = readJson(f('quiz-results.json'), []);
    all.push({ bugId: quiz.bugId, developer: b.developer || '', score, of: marks.length, at: new Date().toISOString() });
    writeJson(f('quiz-results.json'), all);
    return { score, of: marks.length, marks };
  },
  'GET /qa-api/quiz/results': () => readJson(f('quiz-results.json'), []),
};

http.createServer(async (req, res) => {
  const send = (code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };
  const key = `${req.method} ${req.url.split('?')[0]}`;
  const handler = routes[key];
  if (!handler) return send(404, { error: `No route ${key}` });
  // A web page on another site must not be able to make the browser call this helper (it can hold an Azure DevOps token).
  const origin = req.headers.origin;
  if (origin && !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return send(403, { error: 'Origin not allowed' });
  if (req.method === 'POST' && !String(req.headers['content-type'] || '').startsWith('application/json')) return send(415, { error: 'Send JSON' });
  let body = {};
  if (req.method === 'POST') {
    let raw = ''; for await (const chunk of req) raw += chunk;
    try { body = raw ? JSON.parse(raw) : {}; } catch { return send(400, { error: 'Body must be JSON' }); }
  }
  try { send(200, await handler(body)); }
  catch (e) { send(e.code || 500, { error: e.message }); }
}).listen(PORT, '127.0.0.1', () => console.log(`QA helper on http://localhost:${PORT} (${adoConfig().ready ? 'Azure DevOps connected' : 'local mode: no Azure DevOps settings'})`));
