// Self-test for the QA helper: runs it against a fake Azure DevOps on this laptop. No network, no token.
// Usage: node tools/qa-server/selftest.mjs      Prints PASS or FAIL for each check.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-selftest-'));
fs.mkdirSync(path.join(tmp, 'tools', 'qa-server'), { recursive: true });
fs.copyFileSync(path.join(here, 'server.mjs'), path.join(tmp, 'tools', 'qa-server', 'server.mjs'));
fs.mkdirSync(path.join(tmp, 'qa'), { recursive: true });
fs.writeFileSync(path.join(tmp, 'qa', 'regression-cases.json'), JSON.stringify([
  { id: 'RT-T1', story: 'REG-102', title: 'Full section refuses', testData: 'S1007; ART105-01', steps: ['Enroll'], expected: 'Refused' }]));
fs.mkdirSync(path.join(tmp, '.qa'));
const ADO = 5991, QA = 5992;
fs.writeFileSync(path.join(tmp, '.qa', 'ado.local.json'), JSON.stringify({ orgUrl: `http://localhost:${ADO}/org`, project: 'P', repository: 'R', pat: 't' }));

const calls = [];
const fake = http.createServer(async (req, res) => {
  let b = ''; for await (const c of req) b += c;
  calls.push({ method: req.method, url: req.url, type: req.headers['content-type'], body: b ? JSON.parse(b) : null });
  const j = (o, code = 200) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
  if (req.url.includes('/refs?')) return j({ value: [{ name: 'refs/heads/master', objectId: 'abc' }] });
  if (req.url.includes('/wit/workitems/$Bug')) return j({ id: 7 });
  if (req.url.includes('/pushes')) return j({ pushId: 1 }, 201);
  if (req.url.includes('/pullrequests')) return j({ pullRequestId: 3 }, 201);
  j({ message: 'unexpected' }, 404);
}).listen(ADO);

const helper = spawn(process.execPath, [path.join(tmp, 'tools', 'qa-server', 'server.mjs')], { env: { ...process.env, QA_PORT: String(QA) } });
await new Promise(r => setTimeout(r, 800));
const post = (p, b) => fetch(`http://localhost:${QA}${p}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).then(r => r.json());
const checks = [];
const check = (name, ok) => { checks.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`); };
try {
  const st = await fetch(`http://localhost:${QA}/qa-api/status`).then(r => r.json());
  check('status shows Azure DevOps connected', st.mode === 'ado');
  const r = await post('/qa-api/results', { caseId: 'RT-T1', status: 'Fail', comment: 'enrolled', tester: 'selftest' });
  check('a Fail result is saved', r.status === 'Fail');
  const bug = await post('/qa-api/bugs', { caseId: 'RT-T1', comment: 'enrolled, seats -1', tester: 'selftest' });
  check('Create bug returns bug 7, a branch and PR 3', bug.bugId === 7 && bug.prId === 3 && bug.branch?.startsWith('bug/7-'));
  check('the bug is a json-patch on $Bug', calls.some(c => c.url.includes('$Bug') && c.type === 'application/json-patch+json'));
  check('the push creates the branch from master with qa/bugs/BUG-7.md',
    calls.some(c => c.url.includes('/pushes') && c.body.refUpdates[0].oldObjectId === 'abc' && c.body.commits[0].changes[0].item.path === '/qa/bugs/BUG-7.md'));
  check('the PR is a draft into master linked to work item 7',
    calls.some(c => c.url.includes('/pullrequests') && c.body.isDraft && c.body.targetRefName === 'refs/heads/master' && c.body.workItemRefs[0].id === '7'));
} finally {
  helper.kill(); fake.close(); fs.rmSync(tmp, { recursive: true, force: true });
}
console.log(checks.every(Boolean) ? 'QA helper self-test: all checks passed' : 'QA helper self-test: FAILED');
process.exit(checks.every(Boolean) ? 0 : 1);
