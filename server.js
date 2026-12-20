/**
 * FlowBoard — Project Management Tool
 * CodeAlpha Full Stack Internship Task 3 · Developed by Haris Khan
 *
 * Storage:
 *  - If DATABASE_URL is set (Vercel/production): PostgreSQL, tables prefixed
 *    pm_ (pm_users, pm_projects, pm_tasks, pm_comments, pm_notifications,
 *    pm_activity, pm_invites, pm_password_resets, pm_sessions). Tables are
 *    auto-created and seeded on first run,
 *    so data is permanent across deployments.
 *  - Otherwise (local dev): a JSON file (data.json) — zero setup.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const DB_FILE = process.env.DATA_FILE || path.join(__dirname, 'data.json');
const COLUMNS = ['To Do', 'In Progress', 'Review', 'Done'];
const ADMIN_EMAIL = 'hariskhangamer4@gmail.com';
const IS_PROD = !!process.env.VERCEL || process.env.NODE_ENV === 'production';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const isEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || '')) && String(v).length <= 254;
const isDateStr = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !isNaN(new Date(v + 'T00:00:00'));
const isColor = v => /^#[0-9a-fA-F]{6}$/.test(String(v || ''));
const cleanStr = (v, max) => String(v ?? '').trim().slice(0, max);
const escHtml = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* Dates are handled in Asia/Karachi so "overdue" flips at local midnight, not UTC. */
const todayKarachi = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi', year:'numeric', month:'2-digit', day:'2-digit' }).format(new Date());
const ROLES = ['viewer', 'commenter', 'member', 'owner'];
const defaultColumns = () => COLUMNS.map((name, i) => ({ id: 'col_' + i, name, wipLimit: 0 }));
const projectColumns = proj => (proj && Array.isArray(proj.columns) && proj.columns.length) ? proj.columns : defaultColumns();
const roleOf = (proj, uid) => !proj ? null : proj.ownerId === uid ? 'owner'
  : (proj.memberRoles && ROLES.includes(proj.memberRoles[uid])) ? proj.memberRoles[uid]
  : (proj.memberIds || []).includes(uid) ? 'member' : null;
const canEdit = (proj, uid) => ['member', 'owner'].includes(roleOf(proj, uid));
const canComment = (proj, uid) => ['commenter', 'member', 'owner'].includes(roleOf(proj, uid));
const isDoneTask = (t, proj) => !!t.completedAt || t.column === 'Done' ||
  (proj ? projectColumns(proj).slice(-1)[0].name === t.column && !!t.completedAt : false);
const touchProject = proj => { if (proj) { proj.boardVersion = (proj.boardVersion || 1) + 1; proj.updatedAt = now(); } };
function nextRecurrenceDate(dateStr, recurrence) {
  const base = isDateStr(dateStr) ? dateStr : todayKarachi();
  const d = new Date(base + 'T00:00:00Z');
  if (recurrence === 'daily') d.setUTCDate(d.getUTCDate() + 1);
  else if (recurrence === 'weekly') d.setUTCDate(d.getUTCDate() + 7);
  else if (recurrence === 'monthly') { const day = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + 1); const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); d.setUTCDate(Math.min(day, last)); }
  else return '';
  return d.toISOString().slice(0, 10);
}
const csvCell = v => { const str = String(v ?? ''); return /[",\n]/.test(str) ? '"' + str.replace(/"/g, '""') + '"' : str; };
function tasksToCsv(tasks, userName) {
  const head = ['Title','Column','Priority','Assignees','Start date','Due date','Labels','Estimate (h)','Logged (h)','Recurrence','Blocked by','Created','Updated'];
  const rows = tasks.map(t => [t.title, t.column, t.priority,
    (t.assigneeIds && t.assigneeIds.length ? t.assigneeIds : [t.assigneeId]).filter(Boolean).map(userName).join('; '),
    t.startDate || '', t.dueDate || '', (t.labels || []).join('; '), t.estimateHours || 0, t.loggedHours || 0,
    t.recurrence || '', (t.dependsOn || []).length, String(t.createdAt || '').slice(0, 10), String(t.updatedAt || '').slice(0, 10)]);
  return [head, ...rows].map(r => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
const TEMPLATES = {
  'software-sprint': { name: 'Software Sprint', description: 'Two-week sprint board: backlog, build, review, ship.',
    columns: ['Backlog', 'In Progress', 'Review', 'Done'],
    tasks: [['Plan sprint & pick tickets','Backlog','High'],['Set up repo & CI','Backlog','Medium'],
      ['Build core feature','In Progress','High'],['Write tests for new code','In Progress','Medium'],
      ['Code review & QA pass','Review','High'],['Deploy & write release notes','Review','Medium']] },
  'marketing-campaign': { name: 'Marketing Campaign', description: 'Campaign from idea to published: content, design, schedule, measure.',
    columns: ['Ideas', 'Creating', 'Scheduled', 'Published'],
    tasks: [['Define audience & message','Ideas','High'],['Draft post copy','Creating','Medium'],
      ['Design visuals','Creating','High'],['Schedule posts','Scheduled','Medium'],
      ['Engage with comments','Scheduled','Low'],['Measure results & report','Ideas','Medium']] },
  'personal-goals': { name: 'Personal Goals', description: 'Simple personal board: this week, doing, done — small steps daily.',
    columns: ['To Do', 'Doing', 'Done'],
    tasks: [['Write down top 3 goals','To Do','High'],['Block 30 minutes daily','Doing','Medium'],
      ['Weekly review on Sunday','To Do','Low']] },
};
const clientIp = req => String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
/* Best-effort in-memory rate limiting (per serverless instance). */
const rateBuckets = new Map();
function rateLimited(key, max, windowMs) {
  const cutoff = Date.now() - windowMs;
  const hits = (rateBuckets.get(key) || []).filter(t => t > cutoff);
  hits.push(Date.now());
  rateBuckets.set(key, hits);
  if (rateBuckets.size > 5000) for (const [k, v] of rateBuckets) if (!v.some(t => t > cutoff)) rateBuckets.delete(k);
  return hits.length > max;
}
const presence = new Map(); // projectId -> Map(userId -> lastSeenMs); best-effort per instance
const hashToken = t => crypto.createHash('sha256').update(String(t)).digest('hex');
function createSession(db, userId) {
  const token = crypto.randomBytes(32).toString('hex');
  db.sessions[hashToken(token)] = { userId, expiresAt: new Date(Date.now() + SESSION_TTL_MS).toISOString() };
  return token;
}
function deleteUserSessions(db, userId, exceptHash) {
  Object.keys(db.sessions).forEach(k => {
    const v = db.sessions[k];
    if ((v && v.userId) === userId && k !== exceptHash) delete db.sessions[k];
  });
}

const id = () => crypto.randomBytes(8).toString('hex');
const now = () => new Date().toISOString();
function hashPassword(pw, salt = crypto.randomBytes(16).toString('hex')) {
  return { salt, hash: crypto.scryptSync(String(pw), salt, 64).toString('hex') };
}
function verifyPassword(pw, user) {
  if (!user || !user.salt || !user.passwordHash) return false;
  const { hash } = hashPassword(pw, user.salt);
  const a = Buffer.from(hash), b = Buffer.from(String(user.passwordHash));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
const DUMMY_USER = (() => { const p = hashPassword(crypto.randomBytes(16).toString('hex')); return { salt: p.salt, passwordHash: p.hash }; })();
const daysFromNow = d => { const t = new Date(); t.setDate(t.getDate() + d); return t.toISOString().slice(0, 10); };

function seed() {
  const mk = (uid, name, username, email, pw, role = 'member') => {
    const p = hashPassword(pw);
    return { id: uid, name, username, email, role, salt: p.salt, passwordHash: p.hash, createdAt: now() };
  };
  // Production never seeds a known password: set ADMIN_PASSWORD in the
  // environment, otherwise a random one is generated (use forgot-password).
  const adminPw = process.env.ADMIN_PASSWORD || (IS_PROD ? crypto.randomBytes(18).toString('hex') : 'velora123');
  if (IS_PROD && !process.env.ADMIN_PASSWORD) console.warn('ADMIN_PASSWORD not set: admin seeded with a random password; use forgot-password to set one.');
  const admin = mk('u_admin', 'Haris Khan', 'admin', ADMIN_EMAIL, adminPw, 'admin');
  if (IS_PROD) return { users: [admin], sessions: {}, projects: [], tasks: [], comments: [], notifications: [], invites: [], password_resets: [], activity: [] };
  // Demo accounts are disabled by default: random unknown password unless
  // DEMO_PASSWORD is explicitly set in the environment (local dev only).
  const demoPw = process.env.DEMO_PASSWORD || crypto.randomBytes(24).toString('base64url');
  const haris = mk('u_haris', 'Haris Khan', 'haris', 'haris@demo.com', demoPw);
  const ali = mk('u_ali', 'Ali Raza', 'ali', 'ali@demo.com', demoPw);
  const sara = mk('u_sara', 'Sara Ahmed', 'sara', 'sara@demo.com', demoPw);
  const p1 = { id: 'p_demo', name: 'Website Launch', description: 'Marketing site redesign — landing page, pricing and blog. Ship before the end of the month.', ownerId: haris.id, memberIds: [haris.id, ali.id, sara.id], color: '#E85D26', dueDate: daysFromNow(21), status: 'Active', createdAt: now() };
  const p2 = { id: 'p_mobile', name: 'Mobile App v2', description: 'Second release of the companion app: offline mode, push notifications and a fresh home screen.', ownerId: haris.id, memberIds: [haris.id, sara.id], color: '#1F6F5B', dueDate: daysFromNow(35), status: 'Active', createdAt: now() };
  const p3 = { id: 'p_brand', name: 'Brand Refresh', description: 'New logo system, colour palette and social templates for the 2027 rebrand.', ownerId: ali.id, memberIds: [ali.id, haris.id], color: '#B7791F', dueDate: daysFromNow(14), status: 'At risk', createdAt: now() };
  const T = (tid, projectId, title, description, column, assigneeId, priority, due, createdBy, labels = []) =>
    ({ id: tid, projectId, title, description, column, assigneeId, priority, dueDate: daysFromNow(due), labels, subtasks: [], attachments: [], checklist: [{ text: 'Plan the work', done: column !== 'To Do' }, { text: 'Build / draft', done: ['Review','Done'].includes(column) }, { text: 'Review & ship', done: column === 'Done' }], createdBy, createdAt: now(), updatedAt: now() });
  const tasks = [
    T('t_1', p1.id, 'Landing page design', 'Hero section, feature grid and pricing table. Follow the new brand sheet.', 'In Progress', haris.id, 'High', 3, haris.id, ['Design']),
    T('t_2', p1.id, 'API integration testing', 'Test auth, tasks and comments endpoints end to end.', 'To Do', ali.id, 'Medium', 4, haris.id, ['Backend']),
    T('t_3', p1.id, 'Write launch announcement', 'Blog post + social copy for launch day.', 'Review', sara.id, 'Low', 5, ali.id, ['Content']),
    T('t_4', p1.id, 'Project setup & repo', 'Folder structure, CI and deployment pipeline ready.', 'Done', haris.id, 'High', -2, haris.id, ['DevOps']),
    T('t_5', p1.id, 'Fix mobile navigation', 'Menu overlaps the hero on small screens.', 'To Do', haris.id, 'High', 1, sara.id, ['Bug', 'Frontend']),
    T('t_6', p1.id, 'SEO meta & sitemap', 'Titles, descriptions, Open Graph and sitemap.xml.', 'In Progress', sara.id, 'Medium', 6, haris.id, ['Marketing']),
    T('t_7', p2.id, 'Offline sync engine', 'Queue mutations locally and sync when back online.', 'In Progress', haris.id, 'High', 7, haris.id, ['Backend']),
    T('t_8', p2.id, 'Push notification flows', 'Permission prompt, categories and quiet hours.', 'To Do', sara.id, 'Medium', 9, haris.id, ['Mobile']),
    T('t_9', p2.id, 'App store screenshots', 'Six screenshots per platform, localised captions.', 'To Do', sara.id, 'Low', 12, sara.id, ['Design']),
    T('t_10', p2.id, 'Crash reporting setup', 'Wire up crash reporting and alerts.', 'Done', haris.id, 'Medium', -1, haris.id, ['DevOps']),
    T('t_11', p3.id, 'Logo concepts round 2', 'Three directions based on round-one feedback.', 'Review', ali.id, 'High', 2, ali.id, ['Design']),
    T('t_12', p3.id, 'Social template pack', 'Post, story and cover templates in the new palette.', 'To Do', haris.id, 'Medium', 8, ali.id, ['Design']),
  ];
  return {
    users: [admin, haris, ali, sara], sessions: {}, projects: [p1, p2, p3], tasks,
    comments: [
      { id: 'c_1', taskId: 't_1', userId: ali.id, text: 'First draft of the hero is ready — take a look when you get a minute.', createdAt: now() },
      { id: 'c_2', taskId: 't_1', userId: sara.id, text: 'Spacing feels much better. Maybe a stronger headline?', createdAt: now() },
      { id: 'c_3', taskId: 't_5', userId: haris.id, text: 'Reproduced on a 360px viewport. Fixing today.', createdAt: now() },
    ],
    notifications: [
      { id: 'n_1', userId: haris.id, text: 'Ali Raza commented on "Landing page design".', read: false, createdAt: now() },
    ],
    invites: [],
    password_resets: [],
    activity: [
      { id: 'a_1', projectId: p1.id, userId: haris.id, text: 'Haris Khan created the project.', createdAt: now() },
      { id: 'a_2', projectId: p1.id, userId: ali.id, text: 'Ali Raza commented on "Landing page design".', createdAt: now() },
      { id: 'a_3', projectId: p2.id, userId: haris.id, text: 'Haris Khan moved "Crash reporting setup" to Done.', createdAt: now() },
    ],
  };
}

/* ---------------- Storage layer ---------------- */
const TABLES = ['users', 'projects', 'tasks', 'comments', 'notifications', 'activity', 'invites', 'password_resets'];
let pool = null;
if (process.env.DATABASE_URL) {
  const { Pool } = require('pg');
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL) ? false : { rejectUnauthorized: false },
    max: 3,
  });
}
let pgReady = null;
function ensurePg() {
  if (!pgReady) pgReady = (async () => {
    for (const t of TABLES)
      await pool.query(`CREATE TABLE IF NOT EXISTS pm_${t} (id TEXT PRIMARY KEY, data JSONB NOT NULL)`);
    await pool.query(`CREATE TABLE IF NOT EXISTS pm_sessions (token TEXT PRIMARY KEY, user_id TEXT NOT NULL)`);
    await pool.query(`ALTER TABLE pm_sessions ADD COLUMN IF NOT EXISTS expires_at TEXT`);
    // Additive expression indexes for scoped lookups (no data change).
    for (const [tbl, expr] of [['pm_tasks',"(data->>'projectId')"],['pm_comments',"(data->>'taskId')"],
        ['pm_notifications',"(data->>'userId')"],['pm_activity',"(data->>'projectId')"],['pm_invites',"(data->>'projectId')"]])
      await pool.query(`CREATE INDEX IF NOT EXISTS ${tbl}_scope_idx ON ${tbl} (${expr})`).catch(() => {});
    const { rows } = await pool.query('SELECT COUNT(*)::int AS c FROM pm_users');
    if (rows[0].c === 0) await persist(seed());
  })();
  return pgReady;
}
let jsonFile = DB_FILE;
function normalize(db){
  for(const t of TABLES) if(!Array.isArray(db[t])) db[t]=[];
  if(!db.sessions||typeof db.sessions!=='object') db.sessions={};
  { const norm={}; for(const [k,v] of Object.entries(db.sessions)){
      if(v&&typeof v==='object'&&v.userId) norm[k]={userId:v.userId,expiresAt:v.expiresAt||new Date(Date.now()+SESSION_TTL_MS).toISOString()};
      else if(typeof v==='string') norm[hashToken(k)]={userId:v,expiresAt:new Date(Date.now()+SESSION_TTL_MS).toISOString()}; }
    db.sessions=norm; }
  db.users.forEach(u=>{u.settings={accent:'#E85D26',notifications:true,compact:false,theme:'light',deadlineReminders:true,reminderDays:2,...(u.settings||{})}});
  db.projects.forEach(pr=>{
    if(!Array.isArray(pr.columns)||!pr.columns.length) pr.columns=defaultColumns();
    pr.columns=pr.columns.slice(0,12).map((c,i)=>({id:String(c.id||('col_'+i)).slice(0,40),name:String(c.name||COLUMNS[i]||'Column').slice(0,40),wipLimit:Math.max(0,Math.min(999,Number(c.wipLimit)||0))}));
    if(!pr.memberRoles||typeof pr.memberRoles!=='object') pr.memberRoles={};
    if(!pr.boardVersion) pr.boardVersion=1;
  });
  const posByCol={};
  db.tasks.forEach(t=>{if(!Array.isArray(t.subtasks))t.subtasks=[];if(!Array.isArray(t.attachments))t.attachments=[];if(!Array.isArray(t.checklist))t.checklist=[];if(!Array.isArray(t.labels))t.labels=[];
    if(!Array.isArray(t.assigneeIds)||!t.assigneeIds.length) t.assigneeIds=t.assigneeId?[t.assigneeId]:[];
    if(!Array.isArray(t.dependsOn)) t.dependsOn=[];
    if(typeof t.position!=='number'){const k=t.projectId+'|'+t.column;posByCol[k]=(posByCol[k]||0)+1000;t.position=posByCol[k];}
    if(!t.version) t.version=1;
    if(t.startDate===undefined) t.startDate=''; if(t.recurrence===undefined) t.recurrence='';
    if(t.estimateHours===undefined) t.estimateHours=0; if(t.loggedHours===undefined) t.loggedHours=0;
    if(t.deletedAt===undefined) t.deletedAt=null;
    if(t.column==='Done'&&!t.completedAt) t.completedAt=t.updatedAt||t.createdAt||now();
  });
  return db;
}
function writeJson(db) {
  try { fs.writeFileSync(jsonFile, JSON.stringify(db, null, 2)); }
  catch { // read-only filesystem (e.g. Vercel without DATABASE_URL) -> /tmp
    jsonFile = '/tmp/flowboard-data.json';
    fs.writeFileSync(jsonFile, JSON.stringify(db, null, 2));
  }
}
async function load() {
  if (!pool) {
    try { return normalize(JSON.parse(fs.readFileSync(jsonFile, 'utf8'))); }
    catch {
      try { return normalize(JSON.parse(fs.readFileSync('/tmp/flowboard-data.json', 'utf8'))); }
      catch { const db = normalize(seed()); writeJson(db); return db; }
    }
  }
  await ensurePg();
  const db = { sessions: {} };
  for (const t of TABLES) {
    const { rows } = await pool.query(`SELECT data FROM pm_${t}`);
    db[t] = rows.map(r => r.data);
  }
  const { rows } = await pool.query('SELECT token, user_id, expires_at FROM pm_sessions');
  rows.forEach(r => { db.sessions[r.token] = r.expires_at ? { userId: r.user_id, expiresAt: r.expires_at } : r.user_id; });
  // Keep a stable, friendly order
  db.projects.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  db.tasks.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  db.activity.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  db.notifications.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  normalize(db);
  db.comments.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  db._orig={sessions:Object.fromEntries(Object.entries(db.sessions).map(([k,v])=>[k,JSON.stringify(v)]))};
  for(const t of TABLES){db._orig[t]={};for(const row of db[t])db._orig[t][row.id]=JSON.stringify(row);}
  return db;
}
async function persist(db) {
  if (!pool) { writeJson(db); return; }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    if (db._orig) {
      // Diff persist: only write rows that changed (fast on serverless + attachments)
      for (const t of TABLES) {
        const seen=new Set();
        for (const row of db[t]) {
          seen.add(row.id);
          const json=JSON.stringify(row);
          if (db._orig[t][row.id]!==json)
            await client.query(`INSERT INTO pm_${t} (id, data) VALUES ($1, $2) ON CONFLICT (id) DO UPDATE SET data=EXCLUDED.data`, [row.id, json]);
        }
        for (const oldId of Object.keys(db._orig[t]))
          if (!seen.has(oldId)) await client.query(`DELETE FROM pm_${t} WHERE id=$1`, [oldId]);
      }
      for (const [token, sess] of Object.entries(db.sessions))
        if (db._orig.sessions[token]!==JSON.stringify(sess))
          await client.query('INSERT INTO pm_sessions (token, user_id, expires_at) VALUES ($1, $2, $3) ON CONFLICT (token) DO UPDATE SET user_id=EXCLUDED.user_id, expires_at=EXCLUDED.expires_at', [token, sess.userId, sess.expiresAt]);
      for (const token of Object.keys(db._orig.sessions))
        if (!(token in db.sessions)) await client.query('DELETE FROM pm_sessions WHERE token=$1', [token]);
    } else {
      for (const t of TABLES) {
        await client.query(`DELETE FROM pm_${t}`);
        for (const row of db[t])
          await client.query(`INSERT INTO pm_${t} (id, data) VALUES ($1, $2)`, [row.id, JSON.stringify(row)]);
      }
      await client.query('DELETE FROM pm_sessions');
      for (const [token, sess] of Object.entries(db.sessions))
        await client.query('INSERT INTO pm_sessions (token, user_id, expires_at) VALUES ($1, $2, $3)', [token, sess.userId, sess.expiresAt]);
    }
    await client.query('COMMIT');
  } catch (e) { await client.query('ROLLBACK'); throw e; }
  finally { client.release(); }
}

/* ---------------- Views / helpers ---------------- */
const publicUser = (u, self = false) => u ? { id: u.id, name: u.name, username: u.username, email: u.email, role: u.role || 'member', title: u.title || '', bio: u.bio || '',
  ...(self ? { settings: { accent: '#E85D26', notifications: true, compact: false, theme: 'light', deadlineReminders: true, reminderDays: 2, ...(u.settings || {}) } } : {}), createdAt: u.createdAt } : null;
function makeViews(db) {
  const userById = uid => db.users.find(u => u.id === uid);
  const attachmentMeta = a => ({ id: a.id, name: a.name, type: a.type, size: a.size,
    uploadedBy: a.uploadedBy, createdAt: a.createdAt, downloadUrl: '/api/attachments/' + a.id });
  const taskView = t => ({ ...t, attachments: (t.attachments || []).map(attachmentMeta),
    assignee: publicUser(userById(t.assigneeId)),
    assignees: (t.assigneeIds && t.assigneeIds.length ? t.assigneeIds : [t.assigneeId]).map(x => publicUser(userById(x))).filter(Boolean),
    comments: db.comments.filter(c => c.taskId === t.id).map(c => ({ ...c, user: publicUser(userById(c.userId)) })) });
  const projectView = p => {
    const tasks = db.tasks.filter(t => t.projectId === p.id && !t.deletedAt);
    const done = tasks.filter(t => isDoneTask(t, p)).length;
    return { ...p, columns: projectColumns(p), owner: publicUser(userById(p.ownerId)),
      members: p.memberIds.map(m => publicUser(userById(m))).filter(Boolean),
      taskCount: tasks.length, doneCount: done,
      progress: tasks.length ? Math.round(done / tasks.length * 100) : 0 };
  };
  return { userById, taskView, projectView, attachmentMeta };
}
function notify(db, userIds, text, exceptId) {
  [...new Set(userIds)].filter(x => x && x !== exceptId)
    .forEach(userId => db.notifications.unshift({ id: id(), userId, text: String(text).slice(0, 300), read: false, createdAt: now() }));
  if (db.notifications.length > 3000) db.notifications.length = 3000;
}
const logActivity = (db, projectId, userId, text, type='general') => {
  db.activity.unshift({ id: id(), projectId, userId, text: String(text).slice(0, 300), type, createdAt: now() });
  if (db.activity.length > 5000) db.activity.length = 5000;
};
function sanitizeSubtasks(list, memberIds=[]){
  if(!Array.isArray(list)) return [];
  return list.slice(0,30).map(x=>({id:String(x.id||id()).slice(0,40),title:String(x.title||x.text||'').trim().slice(0,160),
    done:!!x.done,assigneeId:memberIds.includes(x.assigneeId)?x.assigneeId:'',dueDate:/^\d{4}-\d{2}-\d{2}$/.test(x.dueDate||'')?x.dueDate:''})).filter(x=>x.title);
}
const ATTACHMENT_TYPES = new Set(['image/png','image/jpeg','image/gif','image/webp','application/pdf','text/plain','text/csv',
  'application/zip','application/msword','application/vnd.ms-excel','application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation']);
function sanitizeAttachments(list,userId,existing=[]){
  if(!Array.isArray(list)) return [];
  return list.slice(0,8).map(x=>{
    if(!x||typeof x!=='object') return null;
    const keep=existing.find(a=>a.id===x.id);
    if(keep && !x.dataUrl) return keep; // metadata-only round-trip keeps stored file
    const m=/^data:([a-z0-9.+-]+\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/]+={0,2})$/.exec(String(x.dataUrl||''));
    if(!m||!ATTACHMENT_TYPES.has(m[1].toLowerCase())||m[2].length>4500000) return null;
    const prev=existing.find(a=>a.id===x.id);
    return {id:String(x.id||id()).slice(0,40),
      name:String(x.name||'attachment').replace(/[\\/\u0000-\u001f\u007f]/g,'_').slice(0,140),
      type:m[1].toLowerCase(),size:Math.round(m[2].length*3/4),
      dataUrl:String(x.dataUrl),uploadedBy:prev?prev.uploadedBy:userId,createdAt:prev?prev.createdAt:now()};
  }).filter(Boolean);
}
const sanitizeLabels = list => Array.isArray(list)
  ? [...new Set(list.map(l => cleanStr(l, 30)).filter(Boolean))].slice(0, 4) : [];
function generateDeadlineReminders(db){
  const todayKey=todayKarachi(); const today=new Date(todayKey+'T00:00:00Z'); const createdList=[];
  for(const task of db.tasks){
    const proj0=db.projects.find(p=>p.id===task.projectId); if(task.deletedAt||isDoneTask(task,proj0)||!task.dueDate) continue;
    const due=new Date(task.dueDate+'T00:00:00Z'); if(isNaN(due)) continue;
    const diff=Math.round((due-today)/864e5);
    const project=db.projects.find(p=>p.id===task.projectId); if(!project) continue;
    const recipients=(task.assigneeIds&&task.assigneeIds.length)?task.assigneeIds:(task.assigneeId?[task.assigneeId]:project.memberIds);
    for(const uid of recipients){
      const u=db.users.find(x=>x.id===uid); if(!u) continue;
      const st=u.settings||{}; const lead=[0,1,2,3,7].includes(Number(st.reminderDays))?Number(st.reminderDays):2;
      if(st.notifications===false||st.deadlineReminders===false||diff>lead||diff<-30) continue;
      const key=`deadline:${task.id}:${task.dueDate}:${todayKey}:${uid}`;
      if(db.notifications.some(n=>n.reminderKey===key)) continue;
      const when=diff<0?`${Math.abs(diff)} day${Math.abs(diff)===1?'':'s'} overdue`:diff===0?'due today':diff===1?'due tomorrow':`due in ${diff} days`;
      const note={id:id(),userId:uid,type:'deadline',reminderKey:key,projectId:project.id,taskId:task.id,
        text:`Deadline reminder: "${task.title}" in ${project.name} is ${when} (${task.dueDate}).`,read:false,createdAt:now()};
      db.notifications.unshift(note); createdList.push(note);
    }
  }
  return createdList;
}


/* ---------------- Password reset ---------------- */
const RESET_TTL_MS = 30 * 60 * 1000; // 30 minutes
const hashResetToken = token => crypto.createHash('sha256').update(String(token)).digest('hex');
const emailConfigured = () => !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
// Dev-only convenience: the raw reset link is returned in the API response
// ONLY outside Vercel / production, so the flow can be tested locally.
// In production the link is delivered by email only, never in a response.
const exposeDevResetLink = req => !IS_PROD &&
  (process.env.ALLOW_DEV_RESET_LINK === '1' ||
   /^(127\.0\.0\.1|::1|::ffff:127\.0\.0\.1)$/.test(String(req.socket.remoteAddress || '')));
const forgotAttempts = new Map(); // email+ip -> [timestamps] (best-effort, per instance)
function forgotRateLimited(key) {
  const cutoff = Date.now() - 15 * 60 * 1000;
  const hits = (forgotAttempts.get(key) || []).filter(t => t > cutoff);
  hits.push(Date.now());
  forgotAttempts.set(key, hits);
  return hits.length > 5;
}
function appOrigin(req) {
  // Prefer configured/platform origins over the Host header (reset-link poisoning).
  if (process.env.APP_URL) return String(process.env.APP_URL).replace(/\/$/, '');
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  const proto = String(req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim() === 'https' ? 'https' : 'http';
  const host = String(req.headers.host || 'localhost').replace(/[^a-zA-Z0-9.:\[\]-]/g, '');
  return `${proto}://${host}`;
}
async function sendResetEmail(to, resetLink) {
  const res = await fetch(process.env.RESEND_API_URL || 'https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM,
      to: [to],
      subject: 'Reset your FlowBoard password',
      text: `We received a request to reset your FlowBoard password.\n\nOpen this link to choose a new password (valid for 30 minutes, single use):\n${resetLink}\n\nIf you did not request this, you can ignore this email - your password will not change.`,
      html: `<p>We received a request to reset your <b>FlowBoard</b> password.</p>`
        + `<p><a href="${resetLink}">Choose a new password</a> - this link is valid for 30 minutes and can be used once.</p>`
        + `<p>If you did not request this, you can ignore this email. Your password will not change.</p>`,
    }),
  });
  if (!res.ok) throw new Error(`Resend responded ${res.status}`);
}
async function sendEmail(to, subject, text) {
  if (!emailConfigured() || !isEmail(to)) return false;
  try {
    const res = await fetch(process.env.RESEND_API_URL || 'https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, text,
        html: '<p>' + escHtml(text).replace(/\n/g, '<br>') + '</p>' }),
    });
    if (!res.ok) { console.error('Email failed:', res.status); return false; }
    return true;
  } catch (e) { console.error('Email failed:', e.message); return false; }
}
function pruneResets(db) {
  const cutoff = Date.now() - RESET_TTL_MS;
  db.password_resets = db.password_resets.filter(r => !r.usedAt && new Date(r.expiresAt).getTime() > cutoff);
}

function setSecurityHeaders(req, res) {
  res.setHeader('Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
    "font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self'; " +
    "object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'");
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  if (IS_PROD || String(req.headers['x-forwarded-proto'] || '').includes('https'))
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
}
function send(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}
function readBody(req) {
  return new Promise(resolve => {
    let body = '', tooLarge = false;
    req.on('data', c => { body += c; if (body.length > 12e6) { tooLarge = true; body = ''; } });
    req.on('end', () => {
      if (tooLarge) return resolve(null);
      if (!body) return resolve({});
      try { const v = JSON.parse(body); resolve(v && typeof v === 'object' && !Array.isArray(v) ? v : null); }
      catch { resolve(null); }
    });
    req.on('error', () => resolve(null));
  });
}
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };

async function handleRequest(req, res) {
  setSecurityHeaders(req, res);
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  // Vercel rewrites pass the original path via __path (see vercel.json)
  const pathname = url.searchParams.get('__path') || url.pathname;
  const parts = pathname.split('/').filter(Boolean);

  if (!pathname.startsWith('/api/')) {
    const file = pathname === '/' ? 'index.html' : pathname.slice(1);
    const filePath = path.join(PUBLIC_DIR, file);
    if ((filePath === PUBLIC_DIR || filePath.startsWith(PUBLIC_DIR + path.sep)) &&
        fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream',
        'Cache-Control': path.extname(filePath) === '.html' ? 'no-cache' : 'public, max-age=3600' });
      return res.end(fs.readFileSync(filePath));
    }
    res.writeHead(200, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-cache' });
    return res.end(fs.readFileSync(path.join(PUBLIC_DIR, 'index.html')));
  }

  try {
    const db = await load();
    const { userById, taskView, projectView, attachmentMeta } = makeViews(db);
    const body = ['POST', 'PUT', 'PATCH'].includes(req.method) ? await readBody(req) : {};
    if (body === null) return send(res, 400, { error: 'Invalid or too-large request body.' });
    const save = () => persist(db);
    // Prune expired sessions.
    let pruned = false;
    for (const [k, v] of Object.entries(db.sessions))
      if (!v || new Date(v.expiresAt) <= new Date()) { delete db.sessions[k]; pruned = true; }
    if (pruned && req.method !== 'GET') await save();

    // Migration safety: the owner's admin account must always exist with admin role.
    if (!db.users.some(u => u.role === 'admin') && !db.users.some(u => u.email === ADMIN_EMAIL)) {
      const pw = process.env.ADMIN_PASSWORD || (IS_PROD ? crypto.randomBytes(18).toString('hex') : 'velora123');
      if (IS_PROD && !process.env.ADMIN_PASSWORD) console.warn('Admin account recreated with a random password; set ADMIN_PASSWORD or use forgot-password.');
      const p = hashPassword(pw);
      db.users.push({ id: 'u_admin', name: 'Haris Khan', username: 'admin', email: ADMIN_EMAIL, role: 'admin', salt: p.salt, passwordHash: p.hash, createdAt: now() });
      await save();
    }

    if (pathname === '/api/health' || pathname.endsWith('/health'))
      return send(res, 200, { ok: true, app: 'FlowBoard', version: '3.0.0', features: ['custom-columns','presence','export','templates','trash'] });
    if (pathname === '/api/cron/reminders' && (req.method === 'GET' || req.method === 'POST')) {
      // Vercel Cron sends Authorization: Bearer $CRON_SECRET when the env var is set.
      if (process.env.CRON_SECRET) {
        const given = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
        const a = Buffer.from(given), b = Buffer.from(process.env.CRON_SECRET);
        if (a.length !== b.length || !crypto.timingSafeEqual(a, b))
          return send(res, 401, { error: 'Unauthorized.' });
      } else if (rateLimited(`cron|${clientIp(req)}`, 12, 60 * 60 * 1000)) {
        return send(res, 429, { error: 'Too many requests.' });
      }
      const created = generateDeadlineReminders(db);
      // Auto-purge trash older than 30 days.
      const purgeBefore = Date.now() - 30 * 864e5;
      const beforeCount = db.tasks.length;
      db.tasks = db.tasks.filter(t => !(t.deletedAt && new Date(t.deletedAt).getTime() < purgeBefore));
      if (created.length || db.tasks.length !== beforeCount) await save();
      let emailed = 0;
      for (const note of created) {
        const u = db.users.find(x => x.id === note.userId);
        if (u && await sendEmail(u.email, 'FlowBoard deadline reminder', note.text + '\n\nOpen FlowBoard: ' + appOrigin(req))) emailed++;
      }
      return send(res, 200, { ok: true, created: created.length, emailed, purged: beforeCount - db.tasks.length,
        emailConfigured: emailConfigured() });
    }

    /* ---- Auth ---- */
    if (pathname === '/api/auth/register' && req.method === 'POST') {
      if (rateLimited(`register|${clientIp(req)}`, 10, 60 * 60 * 1000))
        return send(res, 429, { error: 'Too many attempts. Please try again later.' });
      const name = cleanStr(body.name, 80);
      const username = cleanStr(body.username, 30).toLowerCase();
      const email = cleanStr(body.email, 254).toLowerCase();
      const password = String(body.password || '');
      if (!name || !/^[a-z0-9_.-]{3,30}$/.test(username) || !isEmail(email) || password.length < 6 || password.length > 128)
        return send(res, 400, { error: 'Name, a valid username (3-30 letters, numbers, _ . -), a valid email and a 6-128 character password are required.' });
      if (email === ADMIN_EMAIL || db.users.some(u => u.username.toLowerCase() === username || u.email.toLowerCase() === email))
        return send(res, 409, { error: 'That username or email is already registered.' });
      const p = hashPassword(password);
      const user = { id: id(), name, username, email, role: 'member', title: '', bio: '', settings: { accent: '#E85D26', notifications: true, compact: false, theme: 'light', deadlineReminders: true, reminderDays: 2 }, salt: p.salt, passwordHash: p.hash, createdAt: now() };
      db.users.push(user);
      const token = createSession(db, user.id);
      await save();
      return send(res, 201, { token, user: publicUser(user, true) });
    }
    if (pathname === '/api/auth/login' && req.method === 'POST') {
      const login = cleanStr(body.login, 254).toLowerCase();
      if (rateLimited(`login|${clientIp(req)}|${login}`, 15, 15 * 60 * 1000) ||
          rateLimited(`login-ip|${clientIp(req)}`, 60, 15 * 60 * 1000))
        return send(res, 429, { error: 'Too many login attempts. Please wait a few minutes and try again.' });
      const candidates = db.users.filter(u => u.username === login || u.email === login);
      if (!candidates.length) verifyPassword('dummy', DUMMY_USER); // equalise timing
      const user = candidates.find(u => verifyPassword(String(body.password || '').slice(0, 128), u));
      if (!user)
        return send(res, 401, { error: 'Incorrect username/email or password.' });
      const token = createSession(db, user.id);
      await save();
      return send(res, 200, { token, user: publicUser(user, true) });
    }


    if (pathname === '/api/auth/forgot-password' && req.method === 'POST') {
      // Generic response either way: never reveal whether the email exists.
      const generic = { ok: true, emailConfigured: emailConfigured(),
        message: 'If an account exists for that email, a password reset link has been sent. The link expires in 30 minutes.' };
      const email = String(body.email || '').toLowerCase().trim();
      const ip = clientIp(req);
      if (!isEmail(email) || forgotRateLimited(`${email}|${ip}`) || rateLimited(`forgot-ip|${ip}`, 20, 15 * 60 * 1000))
        return send(res, 200, generic);
      const account = db.users.find(u => u.email === email);
      if (!account) return send(res, 200, generic);
      pruneResets(db);
      // A new request invalidates any earlier unused links for this account.
      db.password_resets = db.password_resets.filter(r => r.userId !== account.id);
      const rawToken = crypto.randomBytes(32).toString('hex');
      db.password_resets.push({ id: id(), userId: account.id, tokenHash: hashResetToken(rawToken),
        expiresAt: new Date(Date.now() + RESET_TTL_MS).toISOString(), usedAt: null, createdAt: now() });
      await save();
      const resetLink = `${appOrigin(req)}/?reset=${rawToken}`;
      if (emailConfigured()) {
        try { await sendResetEmail(account.email, resetLink); }
        catch (e) { console.error('Password reset email failed:', e.message); }
      } else {
        console.warn('Password reset requested but RESEND_API_KEY / EMAIL_FROM are not configured; no email sent.');
      }
      return send(res, 200, exposeDevResetLink(req) ? { ...generic, devResetLink: resetLink } : generic);
    }
    if (pathname === '/api/auth/reset-password/validate' && req.method === 'POST') {
      if (rateLimited(`reset-validate|${clientIp(req)}`, 30, 15 * 60 * 1000))
        return send(res, 429, { error: 'Too many attempts. Please try again later.' });
      const row = db.password_resets.find(r => r.tokenHash === hashResetToken(body.token || ''));
      const valid = !!row && !row.usedAt && new Date(row.expiresAt) > new Date();
      return send(res, 200, { valid });
    }
    if (pathname === '/api/auth/reset-password' && req.method === 'POST') {
      if (rateLimited(`reset|${clientIp(req)}`, 30, 15 * 60 * 1000))
        return send(res, 429, { error: 'Too many attempts. Please try again later.' });
      const newPassword = String(body.newPassword || body.password || '');
      if (newPassword.length < 6 || newPassword.length > 128)
        return send(res, 400, { error: 'New password must be at least 6 characters.' });
      const row = db.password_resets.find(r => r.tokenHash === hashResetToken(body.token || ''));
      if (!row || row.usedAt || new Date(row.expiresAt) <= new Date())
        return send(res, 400, { error: 'This reset link is invalid or has expired. Please request a new one.' });
      const account = db.users.find(u => u.id === row.userId);
      if (!account) return send(res, 400, { error: 'This reset link is invalid or has expired. Please request a new one.' });
      const p = hashPassword(newPassword); account.salt = p.salt; account.passwordHash = p.hash;
      row.usedAt = now(); // single use
      db.password_resets = db.password_resets.filter(r => r.userId !== account.id || r.id === row.id);
      // Force every existing session to sign in again with the new password.
      deleteUserSessions(db, account.id);
      await save();
      return send(res, 200, { ok: true, message: 'Password updated. Sign in with your new password.' });
    }

    if (parts[0]==='api' && parts[1]==='invites' && parts[2] && req.method==='GET') {
      if (rateLimited(`invite-info|${clientIp(req)}`, 60, 15 * 60 * 1000))
        return send(res, 429, { error: 'Too many attempts. Please try again later.' });
      const invite=db.invites.find(x=>x.code===parts[2]);
      if(!invite) return send(res,404,{error:'Invite not found.'});
      const project=db.projects.find(p=>p.id===invite.projectId);
      const expired=new Date(invite.expiresAt)<new Date();
      return send(res,200,{invite:{status:expired?'expired':invite.status,expiresAt:invite.expiresAt,
        projectName:project?project.name:'FlowBoard project',inviter:(userById(invite.createdBy)||{}).name||'A teammate'}});
    }
    const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    const tokenHash = token ? hashToken(token) : '';
    const session = tokenHash ? db.sessions[tokenHash] : null;
    const user = session ? userById(session.userId) : null;
    if (!user) return send(res, 401, { error: 'Login required.' });
    const isAdmin = user.role === 'admin';
    const canAccess = p => p && p.memberIds.includes(user.id); // admin sees aggregates only, not contents

    if (pathname === '/api/auth/logout' && req.method === 'POST') {
      delete db.sessions[tokenHash]; await save(); return send(res, 200, { ok: true });
    }
    if (pathname === '/api/me' && req.method === 'GET') return send(res, 200, { user: publicUser(user, true) });
    if (pathname === '/api/templates' && req.method === 'GET')
      return send(res, 200, { templates: Object.entries(TEMPLATES).map(([key, t]) =>
        ({ key, name: t.name, description: t.description, columns: t.columns, taskCount: t.tasks.length })) });
    if (parts[0] === 'api' && parts[1] === 'attachments' && parts[2] && req.method === 'GET') {
      const ownerTask = db.tasks.find(t => (t.attachments || []).some(a => a.id === parts[2]));
      const att = ownerTask && ownerTask.attachments.find(a => a.id === parts[2]);
      const proj = ownerTask && db.projects.find(p => p.id === ownerTask.projectId);
      if (!att || !canAccess(proj)) return send(res, 404, { error: 'Attachment not found or no access.' });
      const m = /^data:([a-z0-9.+-]+\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/]+={0,2})$/.exec(String(att.dataUrl || ''));
      if (!m || !ATTACHMENT_TYPES.has(m[1].toLowerCase())) return send(res, 404, { error: 'Attachment not found.' });
      const buf = Buffer.from(m[2], 'base64');
      res.writeHead(200, { 'Content-Type': m[1].toLowerCase(), 'Content-Length': buf.length,
        'Content-Disposition': `attachment; filename="${String(att.name).replace(/["\\]/g, '_')}"`,
        'Cache-Control': 'private, no-store' });
      return res.end(buf);
    }
    if (pathname === '/api/users' && req.method === 'GET') {
      // Only people who share a project with you (admin sees everyone).
      const visible = new Set([user.id]);
      db.projects.forEach(p => { if (p.memberIds.includes(user.id)) p.memberIds.forEach(m => visible.add(m)); });
      return send(res, 200, { users: db.users.filter(u => visible.has(u.id)).map(u => publicUser(u)) });
    }
    if (pathname === '/api/invites/accept' && req.method === 'POST') {
      if (rateLimited(`invite-accept|${user.id}|${clientIp(req)}`, 20, 15 * 60 * 1000))
        return send(res, 429, { error: 'Too many attempts. Please try again later.' });
      const invite=db.invites.find(x=>x.code===String(body.code||''));
      if(!invite) return send(res,404,{error:'Invite not found.'});
      if(invite.status!=='pending') return send(res,409,{error:'This invite has already been used or revoked.'});
      if(new Date(invite.expiresAt)<new Date()){invite.status='expired';await save();return send(res,410,{error:'This invite has expired. Ask for a new link.'});}
      const project=db.projects.find(p=>p.id===invite.projectId);
      if(!project) return send(res,404,{error:'Project no longer exists.'});
      if(String(user.email).toLowerCase()!==String(invite.email).toLowerCase())
        return send(res,403,{error:'This invite was sent to a different email address. Sign in with the invited email to accept it.'});
      if(!project.memberIds.includes(user.id)) project.memberIds.push(user.id);
      project.memberRoles=project.memberRoles||{}; if(project.ownerId!==user.id) project.memberRoles[user.id]=invite.role||'member';
      touchProject(project);
      invite.status='accepted';invite.acceptedBy=user.id;invite.acceptedAt=now();
      logActivity(db,project.id,user.id,`${user.name} joined via invite link.`,'member');
      notify(db,project.memberIds,`${user.name} joined "${project.name}" via invite.`,user.id);
      await save();return send(res,200,{project:projectView(project)});
    }
    if (pathname === '/api/reminders/run' && req.method === 'POST') {
      const created=generateDeadlineReminders(db); if(created.length) await save();
      return send(res,200,{ok:true,created:created.length,notifications:db.notifications.filter(n=>n.userId===user.id).slice(0,50)});
    }

    /* ---- Settings / profile ---- */
    if (pathname === '/api/me' && req.method === 'PATCH') {
      const name = cleanStr(body.name, 80);
      const username = cleanStr(body.username, 30).toLowerCase();
      const email = cleanStr(body.email, 254).toLowerCase();
      if (!name || !username || !email) return send(res, 400, { error: 'Name, username and email are required.' });
      if (username !== user.username && !/^[a-z0-9_.-]{3,30}$/.test(username))
        return send(res, 400, { error: 'Username must be 3-30 letters, numbers, _ . or -.' });
      if (email !== user.email && !isEmail(email))
        return send(res, 400, { error: 'Enter a valid email address.' });
      if (email === ADMIN_EMAIL && user.id !== 'u_admin')
        return send(res, 409, { error: 'That username or email is already in use.' });
      if (db.users.some(u => u.id !== user.id &&
          ((username !== user.username && u.username === username) || (email !== user.email && u.email === email))))
        return send(res, 409, { error: 'That username or email is already in use.' });
      user.name = name; user.username = username; user.email = email;
      user.title = String(body.title || '').slice(0, 80);
      user.bio = String(body.bio || '').slice(0, 300);
      if (body.settings && typeof body.settings === 'object')
        user.settings = { accent: /^#[0-9a-fA-F]{6}$/.test(body.settings.accent || '') ? body.settings.accent : '#E85D26',
          notifications: body.settings.notifications !== false, compact: !!body.settings.compact,
          theme: body.settings.theme==='dark'?'dark':'light',
          deadlineReminders: body.settings.deadlineReminders !== false,
          reminderDays: [0,1,2,3,7].includes(Number(body.settings.reminderDays))?Number(body.settings.reminderDays):2 };
      await save(); return send(res, 200, { user: publicUser(user, true) });
    }
    if (pathname === '/api/me/password' && req.method === 'POST') {
      if (!verifyPassword(String(body.currentPassword || ''), user))
        return send(res, 401, { error: 'Current password is incorrect.' });
      if (String(body.newPassword || '').length < 6 || String(body.newPassword || '').length > 128)
        return send(res, 400, { error: 'New password must be 6-128 characters.' });
      const p = hashPassword(body.newPassword); user.salt = p.salt; user.passwordHash = p.hash;
      db.password_resets = db.password_resets.filter(r => r.userId !== user.id);
      deleteUserSessions(db, user.id, tokenHash); // sign out other devices
      await save(); return send(res, 200, { ok: true });
    }
    if (pathname === '/api/me' && req.method === 'DELETE') {
      if (isAdmin) return send(res, 400, { error: 'The admin account cannot be deleted.' });
      db.users = db.users.filter(u => u.id !== user.id);
      db.projects.forEach(p => { p.memberIds = p.memberIds.filter(m => m !== user.id); });
      deleteUserSessions(db, user.id);
      await save(); return send(res, 200, { ok: true });
    }

    /* ---- Global search + calendar ---- */
    if (pathname === '/api/search' && req.method === 'GET') {
      const q = String(url.searchParams.get('q') || '').toLowerCase().trim().slice(0, 100);
      const myProjects = db.projects.filter(p => p.memberIds.includes(user.id));
      const myIds = myProjects.map(p => p.id);
      if (!q) return send(res, 200, { projects: [], tasks: [], people: [] });
      return send(res, 200, {
        projects: myProjects.filter(p => p.name.toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q)).map(projectView),
        tasks: db.tasks.filter(t => !t.deletedAt && myIds.includes(t.projectId) && (t.title.toLowerCase().includes(q) || (t.description || '').toLowerCase().includes(q)))
          .slice(0, 20).map(t => ({ ...taskView(t), projectName: (db.projects.find(p => p.id === t.projectId) || {}).name })),
        people: db.users.filter(u => {
            const shares = u.id === user.id ||
              db.projects.some(p => p.memberIds.includes(user.id) && p.memberIds.includes(u.id));
            return shares && (u.name.toLowerCase().includes(q) || u.username.includes(q) || u.email.includes(q));
          }).slice(0, 20).map(u => publicUser(u)),
      });
    }
    if (pathname === '/api/calendar' && req.method === 'GET') {
      const myProjects = db.projects.filter(p => p.memberIds.includes(user.id));
      const myIds = myProjects.map(p => p.id);
      return send(res, 200, {
        tasks: db.tasks.filter(t => !t.deletedAt && myIds.includes(t.projectId) && t.dueDate)
          .map(t => ({ ...taskView(t), projectName: (db.projects.find(p => p.id === t.projectId) || {}).name,
            projectColor: (db.projects.find(p => p.id === t.projectId) || {}).color })),
        projects: myProjects.filter(p => p.dueDate).map(projectView),
      });
    }

    /* ---- Dashboard ---- */
    if (pathname === '/api/dashboard' && req.method === 'GET') {
      if(generateDeadlineReminders(db).length) await save();
      const myProjects = db.projects.filter(p => p.memberIds.includes(user.id));
      const myProjectIds = myProjects.map(p => p.id);
      const tasks = db.tasks.filter(t => !t.deletedAt && myProjectIds.includes(t.projectId));
      const mine = tasks.filter(t => (t.assigneeIds || [t.assigneeId]).includes(user.id));
      const today = todayKarachi();
      return send(res, 200, {
        stats: {
          projects: myProjects.length,
          totalTasks: tasks.length,
          doneTasks: tasks.filter(t => isDoneTask(t, db.projects.find(p => p.id === t.projectId))).length,
          inProgress: tasks.filter(t => t.column === 'In Progress').length,
          overdue: tasks.filter(t => !isDoneTask(t, db.projects.find(p => p.id === t.projectId)) && t.dueDate && t.dueDate < today).length,
          myOpen: mine.filter(t => !isDoneTask(t, db.projects.find(p => p.id === t.projectId))).length,
          completion: tasks.length ? Math.round(tasks.filter(t => isDoneTask(t, db.projects.find(p => p.id === t.projectId))).length / tasks.length * 100) : 0,
        },
        byColumn: COLUMNS.map(c => ({ column: c, count: tasks.filter(t => t.column === c).length })),
        byPriority: ['High', 'Medium', 'Low'].map(p => ({ priority: p, count: tasks.filter(t => !isDoneTask(t, db.projects.find(pr => pr.id === t.projectId)) && t.priority === p).length })),
        projects: myProjects.map(projectView),
        myTasks: mine.filter(t => !isDoneTask(t, db.projects.find(p => p.id === t.projectId)))
          .sort((a, b) => String(a.dueDate || '9999').localeCompare(String(b.dueDate || '9999')))
          .slice(0, 8).map(t => ({ ...taskView(t), projectName: (db.projects.find(p => p.id === t.projectId) || {}).name })),
        dueSoon: tasks.filter(t => !isDoneTask(t, db.projects.find(p => p.id === t.projectId)) && t.dueDate && t.dueDate >= today && t.dueDate <= new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10))
          .sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 6)
          .map(t => ({ ...taskView(t), projectName: (db.projects.find(p => p.id === t.projectId) || {}).name })),
        weekActivity: Array.from({ length: 7 }, (_, i) => {
          const d = new Date(); d.setDate(d.getDate() - (6 - i));
          const key = d.toISOString().slice(0, 10);
          return { day: d.toLocaleDateString('en-GB', { weekday: 'short' }), date: key,
            count: db.activity.filter(a => myProjectIds.includes(a.projectId) && String(a.createdAt).slice(0, 10) === key).length };
        }),
        onboarding: { hasProject: myProjects.length > 0, hasTask: tasks.length > 0,
          hasTeammate: myProjects.some(p => p.memberIds.length > 1),
          hasDone: tasks.some(t => isDoneTask(t, db.projects.find(p => p.id === t.projectId))) },
        activity: db.activity.filter(a => myProjectIds.includes(a.projectId)).slice(0, 12)
          .map(a => ({ ...a, user: publicUser(userById(a.userId)), projectName: (db.projects.find(p => p.id === a.projectId) || {}).name })),
      });
    }

    /* ---- Notifications ---- */
    if (pathname === '/api/notifications' && req.method === 'GET') {
      if(generateDeadlineReminders(db).length) await save();
      return send(res, 200, { notifications: db.notifications.filter(n => n.userId === user.id).slice(0, 50) });
    }
    if (pathname === '/api/notifications/read' && req.method === 'POST') {
      db.notifications.filter(n => n.userId === user.id).forEach(n => { n.read = true; });
      await save(); return send(res, 200, { ok: true });
    }

    if (pathname === '/api/notifications/clear' && req.method === 'POST') {
      db.notifications = db.notifications.filter(n => n.userId !== user.id);
      await save(); return send(res, 200, { ok: true });
    }

    /* ---- Admin ---- */
    if (parts[0] === 'api' && parts[1] === 'admin') {
      if (!isAdmin) return send(res, 403, { error: 'Admin access only.' });
      if (pathname === '/api/admin/overview' && req.method === 'GET') {
        const today = todayKarachi();
        return send(res, 200, {
          storage: pool ? 'PostgreSQL (pm_ tables)' : 'Local JSON file',
          stats: {
            users: db.users.length, projects: db.projects.length, tasks: db.tasks.filter(t => !t.deletedAt).length,
            doneTasks: db.tasks.filter(t => !t.deletedAt && isDoneTask(t, db.projects.find(p => p.id === t.projectId))).length,
            overdue: db.tasks.filter(t => !t.deletedAt && !isDoneTask(t, db.projects.find(p => p.id === t.projectId)) && t.dueDate && t.dueDate < today).length,
            comments: db.comments.length,
          },
          byColumn: COLUMNS.map(c => ({ column: c, count: db.tasks.filter(t => !t.deletedAt && t.column === c).length })),
          users: db.users.map(u => ({ ...publicUser(u),
            projectCount: db.projects.filter(p => p.memberIds.includes(u.id)).length,
            taskCount: db.tasks.filter(t => t.assigneeId === u.id).length })),
          // Privacy: aggregates only — no project names, descriptions or task contents.
          projects: db.projects.map(p => { const ts = db.tasks.filter(t => t.projectId === p.id && !t.deletedAt);
            return { id: p.id, memberCount: p.memberIds.length, taskCount: ts.length,
              doneCount: ts.filter(t => isDoneTask(t, p)).length,
              progress: ts.length ? Math.round(ts.filter(t => isDoneTask(t, p)).length / ts.length * 100) : 0,
              createdAt: p.createdAt }; }),
          recentTasks: [], activity: [],
        });
      }
      if (parts[2] === 'users' && parts[3] && req.method === 'DELETE') {
        const target = userById(parts[3]);
        if (!target) return send(res, 404, { error: 'User not found.' });
        if (target.role === 'admin') return send(res, 400, { error: 'The admin account cannot be deleted.' });
        db.users = db.users.filter(u => u.id !== target.id);
        db.projects.forEach(p => { p.memberIds = p.memberIds.filter(m => m !== target.id); });
        deleteUserSessions(db, target.id);
        await save(); return send(res, 200, { ok: true });
      }
      if (parts[2] === 'projects' && parts[3] && req.method === 'DELETE') {
        const project = db.projects.find(p => p.id === parts[3]);
        if (!project) return send(res, 404, { error: 'Project not found.' });
        const taskIds = db.tasks.filter(t => t.projectId === project.id).map(t => t.id);
        db.comments = db.comments.filter(c => !taskIds.includes(c.taskId));
        db.tasks = db.tasks.filter(t => t.projectId !== project.id);
        db.projects = db.projects.filter(p => p.id !== project.id);
        db.invites = db.invites.filter(x => x.projectId !== project.id);
        db.activity = db.activity.filter(a => a.projectId !== project.id);
        await save(); return send(res, 200, { ok: true });
      }
      return send(res, 404, { error: 'Route not found.' });
    }

    /* ---- Projects ---- */
    if (pathname === '/api/projects' && req.method === 'GET')
      return send(res, 200, { projects: db.projects.filter(p => p.memberIds.includes(user.id)).map(projectView) });
    if (pathname === '/api/projects' && req.method === 'POST') {
      if (!cleanStr(body.name, 120) && !TEMPLATES[body.template]) return send(res, 400, { error: 'Project name is required.' });
      if (body.dueDate && !isDateStr(body.dueDate)) return send(res, 400, { error: 'Due date must be a valid date.' });
      const tpl = TEMPLATES[body.template] || null;
      const project = { id: id(), name: cleanStr(body.name, 120) || (tpl ? tpl.name : ''),
        description: cleanStr(body.description, 2000) || (tpl ? tpl.description : ''),
        ownerId: user.id, memberIds: [user.id], memberRoles: { [user.id]: 'owner' },
        columns: tpl ? tpl.columns.map((name, i) => ({ id: 'col_' + i, name, wipLimit: 0 })) : defaultColumns(),
        boardVersion: 1,
        color: isColor(body.color) ? body.color : '#E85D26',
        dueDate: isDateStr(body.dueDate) ? body.dueDate : '', status: ['Active','At risk','On hold','Completed'].includes(body.status) ? body.status : 'Active', createdAt: now() };
      db.projects.push(project);
      if (tpl) tpl.tasks.forEach(([title, column, priority], i) => db.tasks.push({
        id: id(), projectId: project.id, title, description: '', column, position: (i + 1) * 1000, version: 1,
        assigneeId: user.id, assigneeIds: [user.id], priority, startDate: '', dueDate: '', labels: [],
        subtasks: [], attachments: [], checklist: [], dependsOn: [], recurrence: '',
        estimateHours: 0, loggedHours: 0, deletedAt: null, completedAt: null,
        createdBy: user.id, createdAt: now(), updatedAt: now() }));
      logActivity(db, project.id, user.id, `${user.name} created the project${tpl ? ' from the ' + tpl.name + ' template' : ''}.`);
      await save();
      return send(res, 201, { project: projectView(project) });
    }

    if (parts[0] === 'api' && parts[1] === 'projects' && parts[2]) {
      const project = db.projects.find(p => p.id === parts[2]);
      if (!canAccess(project)) return send(res, 404, { error: 'Project not found or no access.' });

      if (parts.length === 3 && req.method === 'GET')
        return send(res, 200, { project: projectView(project), columns: projectColumns(project).map(c => c.name),
          columnDefs: projectColumns(project), myRole: roleOf(project, user.id), boardVersion: project.boardVersion || 1,
          tasks: db.tasks.filter(t => t.projectId === project.id && !t.deletedAt)
            .sort((a, b) => (a.position || 0) - (b.position || 0)).map(taskView),
          activity: db.activity.filter(a => a.projectId === project.id).slice(0, 100)
            .map(a => ({ ...a, user: publicUser(userById(a.userId)) })) });
      if (parts.length === 3 && req.method === 'PATCH') {
        if (project.ownerId !== user.id) return send(res, 403, { error: 'Only the project owner can edit it.' });
        if (body.name !== undefined) { if (!cleanStr(body.name, 120)) return send(res, 400, { error: 'Project name is required.' }); project.name = cleanStr(body.name, 120); }
        if (body.description !== undefined) project.description = cleanStr(body.description, 2000);
        if (body.color !== undefined) { if (!isColor(body.color)) return send(res, 400, { error: 'Colour must be a hex value like #E85D26.' }); project.color = body.color; }
        if (body.dueDate !== undefined) { if (body.dueDate && !isDateStr(body.dueDate)) return send(res, 400, { error: 'Due date must be a valid date.' }); project.dueDate = body.dueDate || ''; }
        if (body.status !== undefined) { if (!['Active','At risk','On hold','Completed'].includes(body.status)) return send(res, 400, { error: 'Invalid project status.' }); project.status = body.status; }
        await save(); return send(res, 200, { project: projectView(project) });
      }
      if (parts.length === 3 && req.method === 'DELETE') {
        if (project.ownerId !== user.id) return send(res, 403, { error: 'Only the project owner can delete it.' });
        const taskIds = db.tasks.filter(t => t.projectId === project.id).map(t => t.id);
        db.comments = db.comments.filter(c => !taskIds.includes(c.taskId));
        db.tasks = db.tasks.filter(t => t.projectId !== project.id);
        db.projects = db.projects.filter(p => p.id !== project.id);
        db.invites = db.invites.filter(x => x.projectId !== project.id);
        db.activity = db.activity.filter(a => a.projectId !== project.id);
        await save(); return send(res, 200, { ok: true });
      }
      if (parts[3] === 'presence' && req.method === 'POST') {
        if (!presence.has(project.id)) presence.set(project.id, new Map());
        const seen = presence.get(project.id); seen.set(user.id, Date.now());
        for (const [uid, ts] of seen) if (Date.now() - ts > 20000) seen.delete(uid);
        return send(res, 200, { boardVersion: project.boardVersion || 1,
          online: [...seen.keys()].map(uid => publicUser(userById(uid))).filter(Boolean) });
      }
      if (parts[3] === 'changes' && req.method === 'GET') {
        const since = Number(url.searchParams.get('since')) || 0;
        return send(res, 200, { boardVersion: project.boardVersion || 1, changed: (project.boardVersion || 1) !== since });
      }
      if (parts[3] === 'export.csv' && req.method === 'GET') {
        const list = db.tasks.filter(t => t.projectId === project.id && !t.deletedAt)
          .sort((a, b) => a.column.localeCompare(b.column) || (a.position || 0) - (b.position || 0));
        const csv = tasksToCsv(list, uid => (userById(uid) || {}).name || '');
        res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${project.name.replace(/[^a-z0-9]+/gi, '-').slice(0, 60) || 'flowboard'}-tasks.csv"`,
          'Cache-Control': 'private, no-store' });
        return res.end('\ufeff' + csv);
      }
      if (parts[3] === 'export.html' && req.method === 'GET') {
        const list = db.tasks.filter(t => t.projectId === project.id && !t.deletedAt)
          .sort((a, b) => a.column.localeCompare(b.column) || (a.position || 0) - (b.position || 0));
        const rows = list.map(t => `<tr><td>${escHtml(t.title)}</td><td>${escHtml(t.column)}</td><td>${escHtml(t.priority)}</td>` +
          `<td>${escHtml((t.assigneeIds || [t.assigneeId]).map(x => (userById(x) || {}).name || '').filter(Boolean).join(', '))}</td>` +
          `<td>${escHtml(t.startDate || '')}</td><td>${escHtml(t.dueDate || '')}</td><td>${escHtml((t.labels || []).join(', '))}</td></tr>`).join('');
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store' });
        return res.end(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escHtml(project.name)} — FlowBoard export</title>` +
          `<style>body{font-family:system-ui,sans-serif;margin:32px;color:#1A1712}table{border-collapse:collapse;width:100%}th,td{border:1px solid #ddd;padding:8px;text-align:left;font-size:14px}th{background:#F6F2EA}@media print{button{display:none}}</style></head>` +
          `<body><h1>${escHtml(project.name)}</h1><p>${list.length} tasks · exported ${todayKarachi()} (Asia/Karachi) · FlowBoard by Haris Khan</p>` +
          `<button onclick="window.print()">Print / Save as PDF</button><table><tr><th>Title</th><th>Column</th><th>Priority</th><th>Assignees</th><th>Start</th><th>Due</th><th>Labels</th></tr>${rows}</table></body></html>`);
      }
      if (parts[3] === 'trash' && req.method === 'GET') {
        return send(res, 200, { tasks: db.tasks.filter(t => t.projectId === project.id && t.deletedAt)
          .sort((a, b) => String(b.deletedAt).localeCompare(String(a.deletedAt))).map(taskView),
          note: 'Trashed tasks are permanently deleted after 30 days.' });
      }
      if (parts[3] === 'columns' && req.method === 'POST' && !parts[4]) {
        if (project.ownerId !== user.id) return send(res, 403, { error: 'Only the project owner can manage columns.' });
        const name = cleanStr(body.name, 40);
        if (!name) return send(res, 400, { error: 'Column name is required.' });
        if (projectColumns(project).some(c => c.name.toLowerCase() === name.toLowerCase()))
          return send(res, 409, { error: 'A column with that name already exists.' });
        if (projectColumns(project).length >= 12) return send(res, 400, { error: 'Maximum 12 columns per project.' });
        project.columns = [...projectColumns(project), { id: id(), name, wipLimit: Math.max(0, Math.min(999, Number(body.wipLimit) || 0)) }];
        touchProject(project); logActivity(db, project.id, user.id, `${user.name} added column "${name}".`, 'task');
        await save(); return send(res, 201, { columns: project.columns });
      }
      if (parts[3] === 'columns' && parts[4] === 'reorder' && req.method === 'POST') {
        if (project.ownerId !== user.id) return send(res, 403, { error: 'Only the project owner can manage columns.' });
        const order = Array.isArray(body.order) ? body.order : [];
        const cols = projectColumns(project);
        if (order.length !== cols.length || !order.every(cid => cols.some(c => c.id === cid)))
          return send(res, 400, { error: 'Invalid column order.' });
        project.columns = order.map(cid => cols.find(c => c.id === cid));
        touchProject(project); await save(); return send(res, 200, { columns: project.columns });
      }
      if (parts[3] === 'columns' && parts[4] && req.method === 'PATCH') {
        if (project.ownerId !== user.id) return send(res, 403, { error: 'Only the project owner can manage columns.' });
        const col = projectColumns(project).find(c => c.id === parts[4]);
        if (!col) return send(res, 404, { error: 'Column not found.' });
        if (body.name !== undefined) {
          const name = cleanStr(body.name, 40);
          if (!name) return send(res, 400, { error: 'Column name is required.' });
          if (projectColumns(project).some(c => c.id !== col.id && c.name.toLowerCase() === name.toLowerCase()))
            return send(res, 409, { error: 'A column with that name already exists.' });
          db.tasks.filter(t => t.projectId === project.id && t.column === col.name).forEach(t => { t.column = name; });
          col.name = name;
        }
        if (body.wipLimit !== undefined) col.wipLimit = Math.max(0, Math.min(999, Number(body.wipLimit) || 0));
        project.columns = projectColumns(project);
        touchProject(project); await save(); return send(res, 200, { columns: project.columns });
      }
      if (parts[3] === 'columns' && parts[4] && req.method === 'DELETE') {
        if (project.ownerId !== user.id) return send(res, 403, { error: 'Only the project owner can manage columns.' });
        const cols = projectColumns(project);
        const col = cols.find(c => c.id === parts[4]);
        if (!col) return send(res, 404, { error: 'Column not found.' });
        if (cols.length <= 1) return send(res, 400, { error: 'A project needs at least one column.' });
        const fallback = cols.find(c => c.id !== col.id);
        db.tasks.filter(t => t.projectId === project.id && t.column === col.name)
          .forEach(t => { t.column = fallback.name; t.completedAt = null; });
        project.columns = cols.filter(c => c.id !== col.id);
        touchProject(project); logActivity(db, project.id, user.id, `${user.name} deleted column "${col.name}" (tasks moved to "${fallback.name}").`, 'task');
        await save(); return send(res, 200, { columns: project.columns });
      }
      if (parts[3] === 'tasks' && parts[4] === 'reorder' && req.method === 'POST') {
        if (!canEdit(project, user.id)) return send(res, 403, { error: 'Your role in this project is read-only.' });
        const colName = cleanStr(body.column, 40);
        const orderedIds = Array.isArray(body.orderedIds) ? body.orderedIds.slice(0, 500) : [];
        if (!projectColumns(project).some(c => c.name === colName))
          return send(res, 400, { error: 'Unknown column.' });
        const lastCol = projectColumns(project).slice(-1)[0].name;
        orderedIds.forEach((tid, i) => {
          const t = db.tasks.find(x => x.id === tid && x.projectId === project.id && !x.deletedAt);
          if (t) { t.column = colName; t.position = (i + 1) * 1000; t.version = (t.version || 1) + 1; t.updatedAt = now();
            t.completedAt = colName === lastCol ? (t.completedAt || now()) : null; }
        });
        touchProject(project); await save();
        return send(res, 200, { ok: true, boardVersion: project.boardVersion });
      }
      if (parts[3] === 'tasks' && parts[4] === 'bulk' && req.method === 'POST') {
        if (!canEdit(project, user.id)) return send(res, 403, { error: 'Your role in this project is read-only.' });
        const ids = Array.isArray(body.ids) ? body.ids.slice(0, 200) : [];
        const targets = db.tasks.filter(t => t.projectId === project.id && !t.deletedAt && ids.includes(t.id));
        if (!targets.length) return send(res, 400, { error: 'No tasks selected.' });
        if (body.action === 'move') {
          if (!projectColumns(project).some(c => c.name === body.column)) return send(res, 400, { error: 'Unknown column.' });
          const lastCol = projectColumns(project).slice(-1)[0].name;
          targets.forEach((t, i) => { t.column = body.column; t.position = Date.now() % 100000 + i * 1000;
            t.completedAt = body.column === lastCol ? (t.completedAt || now()) : null;
            t.version = (t.version || 1) + 1; t.updatedAt = now(); });
        } else if (body.action === 'delete') {
          targets.forEach(t => { t.deletedAt = now(); t.version = (t.version || 1) + 1; });
        } else if (body.action === 'assign') {
          if (!project.memberIds.includes(body.assigneeId)) return send(res, 400, { error: 'Assignee must be a project member.' });
          targets.forEach(t => { t.assigneeId = body.assigneeId; t.assigneeIds = [body.assigneeId];
            t.version = (t.version || 1) + 1; t.updatedAt = now(); });
          notify(db, [body.assigneeId], `${user.name} assigned you ${targets.length} task(s) in "${project.name}".`, user.id);
        } else return send(res, 400, { error: 'Unknown bulk action.' });
        touchProject(project);
        logActivity(db, project.id, user.id, `${user.name} bulk-${body.action} ${targets.length} task(s).`, 'task');
        await save(); return send(res, 200, { ok: true, count: targets.length });
      }
      if (parts[3] === 'activity' && req.method === 'GET') {
        const q=String(url.searchParams.get('q')||'').toLowerCase();
        const type=String(url.searchParams.get('type')||'');
        let list=db.activity.filter(a=>a.projectId===project.id);
        if(type) list=list.filter(a=>(a.type||'general')===type);
        if(q) list=list.filter(a=>a.text.toLowerCase().includes(q));
        return send(res,200,{activity:list.slice(0,100).map(a=>({...a,user:publicUser(userById(a.userId))}))});
      }
      if (parts[3] === 'invites' && req.method === 'GET') {
        if(project.ownerId!==user.id) return send(res,403,{error:'Only the project owner can view invite links.'});
        return send(res,200,{invites:db.invites.filter(x=>x.projectId===project.id)
          .sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)))
          .map(x=>({...x,inviter:publicUser(userById(x.createdBy))}))});
      }
      if (parts[3] === 'invites' && req.method === 'POST') {
        if(project.ownerId!==user.id) return send(res,403,{error:'Only the project owner can create invite links.'});
        const email=String(body.email||'').toLowerCase().trim();
        if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return send(res,400,{error:'Enter a valid email address for the invite.'});
        const existing=db.users.find(u=>u.email===email);
        if(existing&&project.memberIds.includes(existing.id)) return send(res,409,{error:'That person is already a project member.'});
        const pending=db.invites.filter(x=>x.projectId===project.id&&x.status==='pending'&&new Date(x.expiresAt)>new Date());
        if(pending.length>=20) return send(res,429,{error:'Too many pending invites for this project. Revoke some first.'});
        pending.filter(x=>x.email===email).forEach(x=>{x.status='revoked'});
        const invite={id:id(),code:crypto.randomBytes(18).toString('hex'),projectId:project.id,email,role:['viewer','commenter','member'].includes(body.role)?body.role:'member',status:'pending',
          createdBy:user.id,createdAt:now(),expiresAt:new Date(Date.now()+7*864e5).toISOString()};
        db.invites.push(invite);
        if(existing) db.notifications.unshift({id:id(),userId:existing.id,type:'invite',inviteCode:invite.code,projectId:project.id,
          text:`${user.name} invited you to join "${project.name}". Open the invite link to accept.`,read:false,createdAt:now()});
        logActivity(db,project.id,user.id,`${user.name} created an invite link for ${email}.`,'member');
        await save();
        const link=`${appOrigin(req)}/?invite=${invite.code}`;
        const emailSent=await sendEmail(email,`Join "${project.name}" on FlowBoard`,
          `${user.name} invited you to join the project "${project.name}" on FlowBoard as a ${invite.role}.\n\nAccept the invite (valid 7 days, sign in with this email address):\n${link}`);
        return send(res,201,{invite,link,emailSent,emailConfigured:emailConfigured()});
      }
      if (parts[3] === 'invites' && parts[4] && req.method === 'DELETE') {
        if(project.ownerId!==user.id) return send(res,403,{error:'Only the project owner can revoke invites.'});
        const invite=db.invites.find(x=>x.id===parts[4]&&x.projectId===project.id);
        if(!invite) return send(res,404,{error:'Invite not found.'});
        invite.status='revoked';await save();return send(res,200,{ok:true});
      }
      if (parts[3] === 'members' && req.method === 'POST') {
        if (project.ownerId !== user.id) return send(res, 403, { error: 'Only the project owner can add members.' });
        const key = cleanStr(body.usernameOrEmail, 254).toLowerCase();
        const member = db.users.find(u => u.username === key || u.email === key);
        if (!member) return send(res, 404, { error: 'No registered user with that username or email. Ask them to create an account first.' });
        if (!project.memberIds.includes(member.id)) {
          project.memberIds.push(member.id);
          project.memberRoles = project.memberRoles || {};
          project.memberRoles[member.id] = ['viewer','commenter','member'].includes(body.role) ? body.role : 'member';
          touchProject(project);
          notify(db, [member.id], `${user.name} added you to "${project.name}".`, user.id);
          logActivity(db, project.id, user.id, `${user.name} added ${member.name} to the project.`);
          await save();
        }
        return send(res, 200, { project: projectView(project) });
      }
      if (parts[3] === 'members' && parts[4] && req.method === 'PATCH') {
        if (project.ownerId !== user.id) return send(res, 403, { error: 'Only the project owner can change roles.' });
        if (parts[4] === project.ownerId) return send(res, 400, { error: 'The owner role cannot be changed.' });
        if (!project.memberIds.includes(parts[4])) return send(res, 404, { error: 'Member not found.' });
        if (!['viewer','commenter','member'].includes(body.role)) return send(res, 400, { error: 'Role must be viewer, commenter or member.' });
        project.memberRoles = project.memberRoles || {}; project.memberRoles[parts[4]] = body.role;
        touchProject(project); await save(); return send(res, 200, { project: projectView(project) });
      }
      if (parts[3] === 'members' && parts[4] && req.method === 'DELETE') {
        if (parts[4] === project.ownerId) return send(res, 400, { error: 'The project owner cannot be removed.' });
        if (project.ownerId !== user.id && parts[4] !== user.id)
          return send(res, 403, { error: 'Only the project owner can remove members.' });
        project.memberIds = project.memberIds.filter(m => m !== parts[4]);
        logActivity(db, project.id, user.id, parts[4] === user.id ? `${user.name} left the project.` : `${user.name} removed a member from the project.`, 'member');
        await save(); return send(res, 200, { project: projectView(project) });
      }
      if (parts[3] === 'tasks' && req.method === 'POST' && !parts[4]) {
        if (!canEdit(project, user.id)) return send(res, 403, { error: 'Your role in this project is read-only.' });
        if (!cleanStr(body.title, 200)) return send(res, 400, { error: 'Task title is required.' });
        if (body.dueDate && !isDateStr(body.dueDate)) return send(res, 400, { error: 'Due date must be a valid date.' });
        if (body.startDate && !isDateStr(body.startDate)) return send(res, 400, { error: 'Start date must be a valid date.' });
        const cols = projectColumns(project);
        const column = cols.some(c => c.name === body.column) ? body.column : cols[0].name;
        const assigneeIds = (Array.isArray(body.assigneeIds) ? body.assigneeIds : [body.assigneeId])
          .filter(x => project.memberIds.includes(x));
        if (!assigneeIds.length) assigneeIds.push(user.id);
        const maxPos = Math.max(0, ...db.tasks.filter(t => t.projectId === project.id && t.column === column && !t.deletedAt).map(t => t.position || 0));
        const task = { id: id(), projectId: project.id, title: cleanStr(body.title, 200),
          description: cleanStr(body.description, 5000), column, position: maxPos + 1000, version: 1,
          assigneeId: assigneeIds[0], assigneeIds,
          priority: ['Low', 'Medium', 'High'].includes(body.priority) ? body.priority : 'Medium',
          startDate: isDateStr(body.startDate) ? body.startDate : '',
          dueDate: isDateStr(body.dueDate) ? body.dueDate : '', labels: sanitizeLabels(body.labels),
          subtasks: sanitizeSubtasks(body.subtasks, project.memberIds), attachments: sanitizeAttachments(body.attachments, user.id),
          checklist: Array.isArray(body.checklist) ? body.checklist.slice(0, 12).map(c => ({ text: String(c.text || '').slice(0, 120), done: !!c.done })).filter(c => c.text) : [],
          dependsOn: Array.isArray(body.dependsOn) ? body.dependsOn.filter(x => db.tasks.some(t => t.id === x && t.projectId === project.id)).slice(0, 10) : [],
          recurrence: ['daily','weekly','monthly'].includes(body.recurrence) ? body.recurrence : '',
          estimateHours: Math.max(0, Math.min(10000, Number(body.estimateHours) || 0)),
          loggedHours: Math.max(0, Math.min(10000, Number(body.loggedHours) || 0)),
          deletedAt: null, completedAt: column === cols.slice(-1)[0].name ? now() : null,
          createdBy: user.id, createdAt: now(), updatedAt: now() };
        db.tasks.push(task);
        notify(db, assigneeIds, `${user.name} assigned you a task: "${task.title}"`, user.id);
        logActivity(db, project.id, user.id, `${user.name} created task "${task.title}".`, 'task');
        touchProject(project);
        await save();
        for (const uid of assigneeIds) { if (uid === user.id) continue;
          const u = userById(uid); if (u) await sendEmail(u.email, `FlowBoard: you were assigned "${task.title}"`,
            `${user.name} assigned you the task "${task.title}" in "${project.name}".\nOpen FlowBoard: ${appOrigin(req)}`); }
        return send(res, 201, { task: taskView(task) });
      }
    }

    /* ---- Tasks ---- */
    if (parts[0] === 'api' && parts[1] === 'tasks' && parts[2]) {
      const task = db.tasks.find(t => t.id === parts[2]);
      const project = task && db.projects.find(p => p.id === task.projectId);
      if (!task || !canAccess(project)) return send(res, 404, { error: 'Task not found or no access.' });

      if (parts.length === 3 && req.method === 'PATCH') {
        if (!canEdit(project, user.id)) return send(res, 403, { error: 'Your role in this project is read-only.' });
        if (task.deletedAt) return send(res, 404, { error: 'Task not found or no access.' });
        if (body.version !== undefined && Number(body.version) !== (task.version || 1))
          return send(res, 409, { error: 'This task was changed by someone else. Refresh the board and try again.', task: taskView(task) });
        const oldColumn = task.column, oldAssignees = [...(task.assigneeIds || [task.assigneeId])];
        const cols = projectColumns(project), lastCol = cols.slice(-1)[0].name;
        if (body.title !== undefined) { if (!cleanStr(body.title, 200)) return send(res, 400, { error: 'Task title is required.' }); task.title = cleanStr(body.title, 200); }
        if (body.description !== undefined) task.description = cleanStr(body.description, 5000);
        if (body.dueDate !== undefined) { if (body.dueDate && !isDateStr(body.dueDate)) return send(res, 400, { error: 'Due date must be a valid date.' }); task.dueDate = body.dueDate || ''; }
        if (body.startDate !== undefined) { if (body.startDate && !isDateStr(body.startDate)) return send(res, 400, { error: 'Start date must be a valid date.' }); task.startDate = body.startDate || ''; }
        if (['Low', 'Medium', 'High'].includes(body.priority)) task.priority = body.priority;
        if (Array.isArray(body.labels)) task.labels = sanitizeLabels(body.labels);
        if (Array.isArray(body.subtasks)) task.subtasks = sanitizeSubtasks(body.subtasks, project.memberIds);
        if (Array.isArray(body.attachments)) task.attachments = sanitizeAttachments(body.attachments, user.id, task.attachments || []);
        if (Array.isArray(body.checklist)) task.checklist = body.checklist.slice(0, 12).map(c => ({ text: String(c.text || '').slice(0, 120), done: !!c.done })).filter(c => c.text);
        if (Array.isArray(body.dependsOn)) task.dependsOn = body.dependsOn
          .filter(x => x !== task.id && db.tasks.some(t => t.id === x && t.projectId === project.id && !t.deletedAt)).slice(0, 10);
        if (body.recurrence !== undefined) task.recurrence = ['daily','weekly','monthly'].includes(body.recurrence) ? body.recurrence : '';
        if (body.estimateHours !== undefined) task.estimateHours = Math.max(0, Math.min(10000, Number(body.estimateHours) || 0));
        if (body.loggedHours !== undefined) task.loggedHours = Math.max(0, Math.min(10000, Number(body.loggedHours) || 0));
        if (Array.isArray(body.assigneeIds)) {
          const list = body.assigneeIds.filter(x => project.memberIds.includes(x));
          if (list.length) { task.assigneeIds = list; task.assigneeId = list[0]; }
        } else if (body.assigneeId && project.memberIds.includes(body.assigneeId)) {
          task.assigneeId = body.assigneeId; task.assigneeIds = [body.assigneeId];
        }
        if (typeof body.position === 'number' && isFinite(body.position)) task.position = body.position;
        let spawned = null;
        if (cols.some(c => c.name === body.column) && body.column !== task.column) {
          if (body.column === lastCol) {
            const blockers = (task.dependsOn || []).map(x => db.tasks.find(t => t.id === x))
              .filter(b => b && !b.deletedAt && !isDoneTask(b, project));
            if (blockers.length) return send(res, 409, { error: `Blocked by: ${blockers.map(b => '"' + b.title + '"').join(', ')}. Finish those first.` });
          }
          task.column = body.column;
          if (body.column === lastCol && oldColumn !== lastCol) {
            task.completedAt = now();
            if (task.recurrence) {
              spawned = { ...JSON.parse(JSON.stringify(task)), id: id(), column: cols[0].name,
                position: Math.max(0, ...db.tasks.filter(t => t.projectId === project.id && t.column === cols[0].name && !t.deletedAt).map(t => t.position || 0)) + 1000,
                version: 1, completedAt: null, deletedAt: null, loggedHours: 0,
                startDate: task.startDate ? nextRecurrenceDate(task.startDate, task.recurrence) : '',
                dueDate: nextRecurrenceDate(task.dueDate, task.recurrence),
                checklist: (task.checklist || []).map(c => ({ ...c, done: false })),
                subtasks: (task.subtasks || []).map(x => ({ ...x, done: false })),
                createdAt: now(), updatedAt: now() };
              db.tasks.push(spawned);
            }
          } else if (body.column !== lastCol) task.completedAt = null;
        }
        task.version = (task.version || 1) + 1;
        task.updatedAt = now();
        if (oldColumn !== task.column) {
          logActivity(db, project.id, user.id, `${user.name} moved "${task.title}" to ${task.column}.`, 'task');
          notify(db, project.memberIds, `"${task.title}" is now in ${task.column}.`, user.id);
          if (spawned) logActivity(db, project.id, user.id, `Recurring task "${task.title}" scheduled again (${task.recurrence}, due ${spawned.dueDate}).`, 'task');
        } else {
          logActivity(db, project.id, user.id, `${user.name} updated task "${task.title}".`, 'task');
        }
        const newAssignees = (task.assigneeIds || []).filter(x => !oldAssignees.includes(x));
        if (newAssignees.length) notify(db, newAssignees, `${user.name} assigned you a task: "${task.title}"`, user.id);
        touchProject(project);
        await save();
        for (const uid of newAssignees) { if (uid === user.id) continue;
          const u = userById(uid); if (u) await sendEmail(u.email, `FlowBoard: you were assigned "${task.title}"`,
            `${user.name} assigned you the task "${task.title}" in "${project.name}".\nOpen FlowBoard: ${appOrigin(req)}`); }
        return send(res, 200, { task: taskView(task), spawnedTaskId: spawned ? spawned.id : null });
      }
      if (parts.length === 3 && req.method === 'DELETE') {
        if (!canEdit(project, user.id)) return send(res, 403, { error: 'Your role in this project is read-only.' });
        if (task.createdBy !== user.id && project.ownerId !== user.id)
          return send(res, 403, { error: 'Only the task creator or project owner can delete this task.' });
        task.deletedAt = now(); task.version = (task.version || 1) + 1;
        logActivity(db, project.id, user.id, `${user.name} moved task "${task.title}" to trash.`, 'task');
        touchProject(project);
        await save(); return send(res, 200, { ok: true, trashed: true });
      }
      if (parts[3] === 'restore' && req.method === 'POST') {
        if (!canEdit(project, user.id)) return send(res, 403, { error: 'Your role in this project is read-only.' });
        task.deletedAt = null; task.version = (task.version || 1) + 1; task.updatedAt = now();
        logActivity(db, project.id, user.id, `${user.name} restored task "${task.title}" from trash.`, 'task');
        touchProject(project);
        await save(); return send(res, 200, { ok: true, task: taskView(task) });
      }
      if (parts[3] === 'permanent' && req.method === 'DELETE') {
        if (task.createdBy !== user.id && project.ownerId !== user.id)
          return send(res, 403, { error: 'Only the task creator or project owner can permanently delete this task.' });
        db.comments = db.comments.filter(c => c.taskId !== task.id);
        db.tasks = db.tasks.filter(t => t.id !== task.id);
        touchProject(project);
        await save(); return send(res, 200, { ok: true });
      }
      if (parts[3] === 'attachments' && req.method === 'POST') {
        if (!canEdit(project, user.id)) return send(res, 403, { error: 'Your role in this project is read-only.' });
        const clean=sanitizeAttachments([body],user.id);
        if(!clean.length) return send(res,400,{error:'File is too large or unsupported. Maximum size is about 3 MB.'});
        if((task.attachments||[]).length>=8) return send(res,400,{error:'Maximum 8 attachments per task.'});
        task.attachments=[...(task.attachments||[]),clean[0]];task.updatedAt=now();
        logActivity(db,project.id,user.id,`${user.name} attached "${clean[0].name}" to "${task.title}".`,'task');
        touchProject(project);await save();return send(res,201,{attachment:attachmentMeta(clean[0]),task:taskView(task)});
      }
      if (parts[3] === 'attachments' && parts[4] && req.method === 'DELETE') {
        if (!canEdit(project, user.id)) return send(res, 403, { error: 'Your role in this project is read-only.' });
        const before=(task.attachments||[]).length;
        task.attachments=(task.attachments||[]).filter(a=>a.id!==parts[4]);
        if(task.attachments.length===before) return send(res,404,{error:'Attachment not found.'});
        task.updatedAt=now();await save();return send(res,200,{ok:true,task:taskView(task)});
      }
      if (parts[3] === 'subtasks' && req.method === 'POST') {
        if (!canEdit(project, user.id)) return send(res, 403, { error: 'Your role in this project is read-only.' });
        const clean=sanitizeSubtasks([body],project.memberIds);
        if(!clean.length) return send(res,400,{error:'Subtask title is required.'});
        task.subtasks=[...(task.subtasks||[]),clean[0]];task.updatedAt=now();
        logActivity(db,project.id,user.id,`${user.name} added subtask "${clean[0].title}" to "${task.title}".`,'task');
        await save();return send(res,201,{subtask:clean[0],task:taskView(task)});
      }
      if (parts[3] === 'subtasks' && parts[4] && req.method === 'PATCH') {
        if (!canEdit(project, user.id)) return send(res, 403, { error: 'Your role in this project is read-only.' });
        const sub=(task.subtasks||[]).find(x=>x.id===parts[4]);
        if(!sub) return send(res,404,{error:'Subtask not found.'});
        if(body.title!==undefined) sub.title=String(body.title).trim().slice(0,160);
        if(body.done!==undefined) sub.done=!!body.done;
        if(body.assigneeId!==undefined) sub.assigneeId=project.memberIds.includes(body.assigneeId)?body.assigneeId:'';
        if(body.dueDate!==undefined) sub.dueDate=/^\d{4}-\d{2}-\d{2}$/.test(body.dueDate)?body.dueDate:'';
        task.updatedAt=now();await save();return send(res,200,{subtask:sub,task:taskView(task)});
      }
      if (parts[3] === 'subtasks' && parts[4] && req.method === 'DELETE') {
        if (!canEdit(project, user.id)) return send(res, 403, { error: 'Your role in this project is read-only.' });
        const before=(task.subtasks||[]).length;
        task.subtasks=(task.subtasks||[]).filter(x=>x.id!==parts[4]);
        if(task.subtasks.length===before) return send(res,404,{error:'Subtask not found.'});
        task.updatedAt=now();await save();return send(res,200,{ok:true,task:taskView(task)});
      }
      if (parts[3] === 'comments' && req.method === 'POST') {
        if (!canComment(project, user.id)) return send(res, 403, { error: 'Your role in this project cannot comment.' });
        if (!String(body.text || '').trim()) return send(res, 400, { error: 'Comment cannot be empty.' });
        const comment = { id: id(), taskId: task.id, userId: user.id, text: cleanStr(body.text, 2000), createdAt: now() };
        db.comments.push(comment);
        const mentionedNames = [...new Set((comment.text.match(/@([a-z0-9_.-]{3,30})/gi) || []).map(x => x.slice(1).toLowerCase()))];
        const mentioned = db.users.filter(u => project.memberIds.includes(u.id) && mentionedNames.includes(u.username.toLowerCase()));
        mentioned.forEach(u => { if (u.id !== user.id)
          db.notifications.unshift({ id: id(), userId: u.id, type: 'mention', projectId: project.id, taskId: task.id,
            text: `${user.name} mentioned you on "${task.title}": ${comment.text.slice(0, 120)}`, read: false, createdAt: now() }); });
        notify(db, project.memberIds.filter(x => !mentioned.some(u => u.id === x)),
          `${user.name} commented on "${task.title}".`, user.id);
        logActivity(db, project.id, user.id, `${user.name} commented on "${task.title}".`, 'task');
        touchProject(project);
        await save();
        for (const u of mentioned) { if (u.id === user.id) continue;
          await sendEmail(u.email, `FlowBoard: ${user.name} mentioned you on "${task.title}"`,
            `${comment.text}\n\nOpen FlowBoard: ${appOrigin(req)}`); }
        return send(res, 201, { comment: { ...comment, user: publicUser(user) }, mentions: mentioned.map(u => u.username) });
      }
    }

    return send(res, 404, { error: 'Route not found.' });
  } catch (err) {
    console.error(err);
    return send(res, 500, { error: 'Server error. Please try again.' });
  }
}

/* Serialize mutations within this instance so two simultaneous edits cannot
   load the same snapshot and overwrite each other (lost-update guard).
   Cross-instance safety additionally comes from task version checks (409). */
let writeQueue = Promise.resolve();
function handler(req, res) {
  if (req.method === 'GET' || req.method === 'HEAD') return handleRequest(req, res);
  const run = () => handleRequest(req, res).catch(e => { console.error(e); try { send(res, 500, { error: 'Server error. Please try again.' }); } catch {} });
  writeQueue = writeQueue.then(run, run);
  return writeQueue;
}
if (require.main === module)
  http.createServer(handler).listen(PORT, () => console.log(`FlowBoard running at http://localhost:${PORT} (storage: ${pool ? 'PostgreSQL' : 'local JSON'})`));

module.exports = handler;
module.exports._test = { tasksToCsv, nextRecurrenceDate, escHtml, todayKarachi, roleOf, TEMPLATES };
