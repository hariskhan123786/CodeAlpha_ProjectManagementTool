/* FlowBoard integration tests — Node built-in test runner, no extra deps.
   Runs the real handler against a throwaway JSON data file. */
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.DATA_FILE = path.join(os.tmpdir(), 'flowboard-test-' + process.pid + '.json');
{ // Pre-seed a test-only admin + a private project the admin is NOT a member of.
  const crypto = require('crypto');
  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = crypto.scryptSync('admintest1', salt, 64).toString('hex');
  fs.writeFileSync(process.env.DATA_FILE, JSON.stringify({
    users: [{ id: 'u_admin', name: 'Test Admin', username: 'admin', email: 'admin@test.dev', role: 'admin', salt, passwordHash, createdAt: new Date().toISOString() }],
    sessions: {}, projects: [{ id: 'p_private', name: 'Secret Project', description: 'private', ownerId: 'someone_else',
      memberIds: ['someone_else'], color: '#E85D26', dueDate: '', status: 'Active', createdAt: new Date().toISOString() }],
    tasks: [], comments: [], notifications: [], invites: [], password_resets: [], activity: [],
  }));
}
delete process.env.DATABASE_URL;
delete process.env.RESEND_API_KEY;
const handler = require('../server.js');
const { tasksToCsv, nextRecurrenceDate, escHtml, todayKarachi } = handler._test;

let server, base, owner, member, viewer, outsider, projectId, taskId;

async function api(pathname, { method = 'GET', token, body } = {}) {
  const res = await fetch(base + pathname, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data; try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data, headers: res.headers, text };
}
async function register(name, username, email) {
  const r = await api('/api/auth/register', { method: 'POST', body: { name, username, email, password: 'testpass1' } });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  return { token: r.data.token, ...r.data.user };
}

before(async () => {
  server = http.createServer(handler);
  await new Promise(r => server.listen(0, r));
  base = 'http://127.0.0.1:' + server.address().port;
  owner = await register('Owner One', 'owner1', 'owner1@test.dev');
  member = await register('Member Two', 'member2', 'member2@test.dev');
  viewer = await register('Viewer Three', 'viewer3', 'viewer3@test.dev');
  outsider = await register('Out Sider', 'outsider4', 'outsider4@test.dev');
  const p = await api('/api/projects', { method: 'POST', token: owner.token, body: { name: 'Test Project' } });
  assert.equal(p.status, 201);
  projectId = p.data.project.id;
  await api(`/api/projects/${projectId}/members`, { method: 'POST', token: owner.token, body: { usernameOrEmail: 'member2' } });
  await api(`/api/projects/${projectId}/members`, { method: 'POST', token: owner.token, body: { usernameOrEmail: 'viewer3', role: 'viewer' } });
  const t = await api(`/api/projects/${projectId}/tasks`, { method: 'POST', token: owner.token,
    body: { title: 'First task', assigneeIds: [member.id] } });
  assert.equal(t.status, 201, JSON.stringify(t.data));
  taskId = t.data.task.id;
});
after(() => { server.close(); try { fs.unlinkSync(process.env.DATA_FILE); } catch {} });

test('health endpoint', async () => {
  const r = await api('/api/health');
  assert.equal(r.status, 200); assert.equal(r.data.ok, true);
});
test('unauthenticated request is rejected', async () => {
  assert.equal((await api('/api/projects')).status, 401);
});
test('outsider cannot access project (404, no leak)', async () => {
  assert.equal((await api('/api/projects/' + projectId, { token: outsider.token })).status, 404);
});
test('viewer role is read-only server-side', async () => {
  const create = await api(`/api/projects/${projectId}/tasks`, { method: 'POST', token: viewer.token, body: { title: 'Nope' } });
  assert.equal(create.status, 403);
  const patch = await api('/api/tasks/' + taskId, { method: 'PATCH', token: viewer.token, body: { title: 'Hacked' } });
  assert.equal(patch.status, 403);
  const comment = await api(`/api/tasks/${taskId}/comments`, { method: 'POST', token: viewer.token, body: { text: 'hi' } });
  assert.equal(comment.status, 403);
  const read = await api('/api/projects/' + projectId, { token: viewer.token });
  assert.equal(read.status, 200); assert.equal(read.data.myRole, 'viewer');
});
test('member can edit tasks', async () => {
  const r = await api('/api/tasks/' + taskId, { method: 'PATCH', token: member.token, body: { description: 'by member' } });
  assert.equal(r.status, 200);
});
test('custom columns: add, rename moves tasks, reorder, delete', async () => {
  const add = await api(`/api/projects/${projectId}/columns`, { method: 'POST', token: owner.token, body: { name: 'QA', wipLimit: 3 } });
  assert.equal(add.status, 201);
  const qa = add.data.columns.find(c => c.name === 'QA');
  assert.equal(qa.wipLimit, 3);
  const memberAdd = await api(`/api/projects/${projectId}/columns`, { method: 'POST', token: member.token, body: { name: 'Nope' } });
  assert.equal(memberAdd.status, 403);
  const rename = await api(`/api/projects/${projectId}/columns/${qa.id}`, { method: 'PATCH', token: owner.token, body: { name: 'Testing' } });
  assert.equal(rename.status, 200);
  const order = rename.data.columns.map(c => c.id).reverse();
  const re = await api(`/api/projects/${projectId}/columns/reorder`, { method: 'POST', token: owner.token, body: { order } });
  assert.equal(re.status, 200); assert.equal(re.data.columns[0].name, 'Testing');
  // restore order then delete Testing
  await api(`/api/projects/${projectId}/columns/reorder`, { method: 'POST', token: owner.token, body: { order: [...order].reverse() } });
  const del = await api(`/api/projects/${projectId}/columns/${qa.id}`, { method: 'DELETE', token: owner.token });
  assert.equal(del.status, 200);
  assert.ok(!del.data.columns.some(c => c.name === 'Testing'));
});
test('card reorder persists position + column', async () => {
  const t2 = await api(`/api/projects/${projectId}/tasks`, { method: 'POST', token: owner.token, body: { title: 'Second task' } });
  const id2 = t2.data.task.id;
  const r = await api(`/api/projects/${projectId}/tasks/reorder`, { method: 'POST', token: owner.token,
    body: { column: 'To Do', orderedIds: [id2, taskId] } });
  assert.equal(r.status, 200);
  const board = await api('/api/projects/' + projectId, { token: owner.token });
  const todo = board.data.tasks.filter(t => t.column === 'To Do');
  assert.equal(todo[0].id, id2);
  assert.ok(todo[0].position < todo[1].position);
});
test('attachment payload excludes base64; download is auth + permission checked', async () => {
  const dataUrl = 'data:text/plain;base64,' + Buffer.from('hello flowboard').toString('base64');
  const up = await api(`/api/tasks/${taskId}/attachments`, { method: 'POST', token: owner.token,
    body: { name: 'note.txt', type: 'text/plain', dataUrl } });
  assert.equal(up.status, 201, JSON.stringify(up.data));
  assert.ok(!JSON.stringify(up.data).includes('base64'), 'response must not contain base64');
  const attId = up.data.attachment.id;
  const board = await api('/api/projects/' + projectId, { token: owner.token });
  assert.ok(!JSON.stringify(board.data).includes('aGVsbG8'), 'board payload must not contain file bytes');
  const dl = await fetch(base + '/api/attachments/' + attId, { headers: { Authorization: 'Bearer ' + member.token } });
  assert.equal(dl.status, 200);
  assert.equal(await dl.text(), 'hello flowboard');
  const denied = await fetch(base + '/api/attachments/' + attId, { headers: { Authorization: 'Bearer ' + outsider.token } });
  assert.equal(denied.status, 404);
  const anon = await fetch(base + '/api/attachments/' + attId);
  assert.equal(anon.status, 401);
  // HTML/SVG attachments stay blocked
  const evil = await api(`/api/tasks/${taskId}/attachments`, { method: 'POST', token: owner.token,
    body: { name: 'x.html', type: 'text/html', dataUrl: 'data:text/html;base64,' + Buffer.from('<script>1</script>').toString('base64') } });
  assert.equal(evil.status, 400);
});
test('invite is email-bound and applies role', async () => {
  const inv = await api(`/api/projects/${projectId}/invites`, { method: 'POST', token: owner.token,
    body: { email: 'outsider4@test.dev', role: 'commenter' } });
  assert.equal(inv.status, 201);
  assert.equal(inv.data.emailSent, false); // no Resend key in tests: graceful, link still returned
  assert.ok(inv.data.link.includes('invite='));
  const wrong = await api('/api/invites/accept', { method: 'POST', token: member.token, body: { code: inv.data.invite.code } });
  assert.equal(wrong.status, 403);
  const ok = await api('/api/invites/accept', { method: 'POST', token: outsider.token, body: { code: inv.data.invite.code } });
  assert.equal(ok.status, 200);
  const board = await api('/api/projects/' + projectId, { token: outsider.token });
  assert.equal(board.data.myRole, 'commenter');
  // commenter can comment but not edit
  assert.equal((await api(`/api/tasks/${taskId}/comments`, { method: 'POST', token: outsider.token, body: { text: 'nice @member2' } })).status, 201);
  assert.equal((await api('/api/tasks/' + taskId, { method: 'PATCH', token: outsider.token, body: { title: 'x' } })).status, 403);
});
test('mention creates notification', async () => {
  const n = await api('/api/notifications', { token: member.token });
  assert.ok(n.data.notifications.some(x => x.type === 'mention'));
});
test('optimistic version conflict returns 409', async () => {
  const board = await api('/api/projects/' + projectId, { token: owner.token });
  const t = board.data.tasks.find(x => x.id === taskId);
  const stale = await api('/api/tasks/' + taskId, { method: 'PATCH', token: owner.token,
    body: { title: 'Stale edit', version: t.version + 99 } });
  assert.equal(stale.status, 409);
  const fresh = await api('/api/tasks/' + taskId, { method: 'PATCH', token: owner.token,
    body: { title: 'First task', version: t.version } });
  assert.equal(fresh.status, 200);
  assert.equal(fresh.data.task.version, t.version + 1);
});
test('recurring task spawns next occurrence on Done', async () => {
  const t = await api(`/api/projects/${projectId}/tasks`, { method: 'POST', token: owner.token,
    body: { title: 'Weekly report', recurrence: 'weekly', dueDate: '2026-12-25' } });
  const done = await api('/api/tasks/' + t.data.task.id, { method: 'PATCH', token: owner.token, body: { column: 'Done' } });
  assert.equal(done.status, 200);
  assert.ok(done.data.spawnedTaskId);
  const board = await api('/api/projects/' + projectId, { token: owner.token });
  const next = board.data.tasks.find(x => x.id === done.data.spawnedTaskId);
  assert.equal(next.dueDate, '2027-01-01');
  assert.equal(next.column, 'To Do');
});
test('dependency blocks move to Done', async () => {
  const blocker = await api(`/api/projects/${projectId}/tasks`, { method: 'POST', token: owner.token, body: { title: 'Blocker' } });
  const blocked = await api(`/api/projects/${projectId}/tasks`, { method: 'POST', token: owner.token,
    body: { title: 'Blocked', dependsOn: [blocker.data.task.id] } });
  const r = await api('/api/tasks/' + blocked.data.task.id, { method: 'PATCH', token: owner.token, body: { column: 'Done' } });
  assert.equal(r.status, 409);
});
test('soft delete, trash list and restore', async () => {
  const t = await api(`/api/projects/${projectId}/tasks`, { method: 'POST', token: owner.token, body: { title: 'Trash me' } });
  assert.equal((await api('/api/tasks/' + t.data.task.id, { method: 'DELETE', token: owner.token })).status, 200);
  const board = await api('/api/projects/' + projectId, { token: owner.token });
  assert.ok(!board.data.tasks.some(x => x.id === t.data.task.id));
  const trash = await api(`/api/projects/${projectId}/trash`, { token: owner.token });
  assert.ok(trash.data.tasks.some(x => x.id === t.data.task.id));
  assert.equal((await api(`/api/tasks/${t.data.task.id}/restore`, { method: 'POST', token: owner.token })).status, 200);
  const board2 = await api('/api/projects/' + projectId, { token: owner.token });
  assert.ok(board2.data.tasks.some(x => x.id === t.data.task.id));
});
test('bulk move and assign', async () => {
  const a = await api(`/api/projects/${projectId}/tasks`, { method: 'POST', token: owner.token, body: { title: 'Bulk A' } });
  const b = await api(`/api/projects/${projectId}/tasks`, { method: 'POST', token: owner.token, body: { title: 'Bulk B' } });
  const r = await api(`/api/projects/${projectId}/tasks/bulk`, { method: 'POST', token: owner.token,
    body: { ids: [a.data.task.id, b.data.task.id], action: 'move', column: 'Review' } });
  assert.equal(r.status, 200); assert.equal(r.data.count, 2);
});
test('CSV export contains tasks and escapes commas', async () => {
  await api(`/api/projects/${projectId}/tasks`, { method: 'POST', token: owner.token, body: { title: 'Comma, title "quoted"' } });
  const res = await fetch(base + `/api/projects/${projectId}/export.csv`, { headers: { Authorization: 'Bearer ' + owner.token } });
  assert.equal(res.status, 200);
  const csv = await res.text();
  assert.ok(csv.includes('Title,Column,Priority'));
  assert.ok(csv.includes('"Comma, title ""quoted"""'));
  assert.ok(!csv.includes('base64'));
});
test('templates create columns and starter tasks', async () => {
  const list = await api('/api/templates', { token: owner.token });
  assert.equal(list.data.templates.length, 3);
  const p = await api('/api/projects', { method: 'POST', token: owner.token, body: { template: 'software-sprint' } });
  assert.equal(p.status, 201);
  const board = await api('/api/projects/' + p.data.project.id, { token: owner.token });
  assert.deepEqual(board.data.columns, ['Backlog', 'In Progress', 'Review', 'Done']);
  assert.ok(board.data.tasks.length >= 5);
});
test('presence heartbeat + board version changes', async () => {
  const before1 = await api(`/api/projects/${projectId}/presence`, { method: 'POST', token: owner.token });
  assert.ok(before1.data.online.some(u => u.id === owner.id));
  const v = before1.data.boardVersion;
  await api(`/api/projects/${projectId}/tasks`, { method: 'POST', token: owner.token, body: { title: 'Version bump' } });
  const changes = await api(`/api/projects/${projectId}/changes?since=${v}`, { token: member.token });
  assert.equal(changes.data.changed, true);
});
test('cron reminders endpoint runs gracefully without secret/email', async () => {
  const r = await api('/api/cron/reminders');
  assert.equal(r.status, 200); assert.equal(r.data.ok, true);
});
test('admin overview is aggregates only (no project contents)', async () => {
  // local seed admin exists outside production; log in via register-free path:
  const login = await api('/api/auth/login', { method: 'POST', body: { login: 'admin', password: 'admintest1' } });
  assert.equal(login.status, 200);
  const r = await api('/api/admin/overview', { token: login.data.token });
  assert.equal(r.status, 200);
  assert.ok(!JSON.stringify(r.data).includes('Secret Project'));
  assert.ok(!JSON.stringify(r.data).includes('Test Project'));
  assert.deepEqual(r.data.recentTasks, []);
  // admin cannot open a project they are not a member of
  assert.equal((await api('/api/projects/' + projectId, { token: login.data.token })).status, 404);
  assert.equal((await api('/api/projects/p_private', { token: login.data.token })).status, 404);
});
test('unit: csv, recurrence, escaping, Karachi date', () => {
  assert.ok(tasksToCsv([{ title: 'a,b', column: 'To Do', priority: 'Low', assigneeIds: [] }], () => '').includes('"a,b"'));
  assert.equal(nextRecurrenceDate('2026-01-31', 'monthly'), '2026-02-28'); // clamped to month end
  assert.equal(nextRecurrenceDate('2026-12-25', 'daily'), '2026-12-26');
  assert.equal(escHtml('<script>alert("x")</script>'), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');
  assert.match(todayKarachi(), /^\d{4}-\d{2}-\d{2}$/);
});
test('XSS payloads in task fields are stored raw but export escapes HTML', async () => {
  const t = await api(`/api/projects/${projectId}/tasks`, { method: 'POST', token: owner.token,
    body: { title: '<img src=x onerror=alert(1)>' } });
  assert.equal(t.status, 201);
  const res = await fetch(base + `/api/projects/${projectId}/export.html`, { headers: { Authorization: 'Bearer ' + owner.token } });
  const html = await res.text();
  assert.ok(!html.includes('<img src=x onerror'));
  assert.ok(html.includes('&lt;img'));
});
