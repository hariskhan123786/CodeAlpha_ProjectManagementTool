# FlowBoard — Project Management Tool

**Live demo:** https://flowboard-pm-gray.vercel.app

**Work, beautifully organised.** A Trello-style project management web app with Kanban
boards, task assignment, priorities, due dates, comments, notifications and an admin
dashboard.

> CodeAlpha Full Stack Development Internship — Task 3: Project Management Tool
> **Developed by Haris Khan**

## Features

- **Landing page** with product overview and one-click demo sign-in
- **Authentication** — register / login with scrypt-hashed passwords and session tokens
- **Forgot / reset password** — "Forgot password?" on the sign-in screen emails a
  secure reset link (SHA-256-hashed token stored server-side, 30-minute expiry,
  single use, generic response so account existence is never revealed; resetting
  signs out all existing sessions). Email is sent via [Resend](https://resend.com)
  when `RESEND_API_KEY` and `EMAIL_FROM` are set; without them no email is sent and
  the UI says so honestly. In local development only (never on Vercel/production)
  the API response includes the reset link so the flow can be tested end to end.
- **Dashboard** — project & task stats, completion rate, tasks-by-status chart,
  open-work-by-priority donut chart, recent activity, tasks assigned to you
- **Projects** — create with colour, search, progress tracking, member management
  (add members by username or email)
- **Kanban board** — custom columns per project (add / rename / delete / reorder,
  optional WIP limits) with drag-and-drop incl. card reorder within and across
  columns (persisted positions), touch drag handle with edge auto-scroll +
  tap-to-move on mobile, scroll-snap columns, client-side search (debounced, no
  refetch per keystroke) + priority / assignee / label / due-date filters, sorting
- **Live collaboration (polling)** — presence heartbeat shows who is online on the
  board; a board-version endpoint auto-refreshes your board when a teammate changes
  something (never mid-edit). Polling-based, not websockets/Realtime
- **Templates & onboarding** — Software Sprint, Marketing Campaign and Personal
  Goals starter boards, plus a first-run checklist on the dashboard
- **Export** — project tasks as CSV, or a printable HTML report (Print / Save as PDF)
- **Tasks** — multiple assignees, priority, start + due dates (Asia/Karachi
  overdue logic), labels, **subtasks**, **recurring tasks** (daily/weekly/monthly —
  completing one schedules the next), **time tracking** (estimate + logged hours),
  **dependencies** (blocked tasks cannot move to the final column), markdown-lite
  descriptions/comments (escaped first — no XSS), **trash with undo/restore**
  (auto-purged after 30 days), **bulk actions** (multi-select move/assign/trash),
  keyboard shortcuts (`N`, `/`, `Ctrl+K`, `?`), and a **timeline/Gantt view**
- **File attachments** — up to 8 files, ~3 MB each. Board/task payloads carry
  metadata only; bytes download via an authenticated, permission-checked
  `/api/attachments/:id` endpoint. (Files still live base64-encoded in the
  database — object storage such as Vercel Blob/S3 is the next step.)
- **Comments** on every task, **full activity history** per project (search + type
  filter) and on the dashboard
- **Email invites** — the server emails the invite via Resend (graceful fallback:
  copy link / mailto still works). Links expire in 7 days, are single-use and
  email-bound. Assignment and @mention emails too; a daily Vercel Cron
  (`/api/cron/reminders`, protected by `CRON_SECRET` when set) sends deadline
  reminders even when nobody opens the app. Note: with Resend's test sender
  (`onboarding@resend.dev`) mail only reaches the account owner — verify a domain
  in Resend for real delivery
- **Per-project roles** — viewer (read-only), commenter, member, owner — enforced
  server-side on every mutation. The admin dashboard shows aggregate stats only,
  never other people's project contents
- **Notifications** — assignments, comments, column moves and **deadline reminders**
  (configurable lead time), with unread badge
- **Calendar** — month view of every task deadline plus upcoming list
- **Global search** (Ctrl+K) — projects, tasks and people
- **Settings** — profile, job title/bio, accent colour, **dark / light theme**,
  compact layout, notification + deadline-reminder preferences, password change,
  account deletion
- **Task checklists** with progress on every card, project deadline & status
- **Team view** — members across your projects
- **Admin dashboard** — workspace-wide users / projects / tasks stats, user and
  project management (admin account only)
- **Fully responsive** — sidebar on desktop, bottom navigation on mobile

## Demo accounts

| Role  | Username / Email            | Password    |
|-------|-----------------------------|-------------|

## Tech stack

- **Backend:** Node.js (built-in `http`, no framework), REST API
- **Frontend:** Vanilla HTML/CSS/JS single-page app, Fraunces + Inter fonts, Lucide icons
- **Database:**
  - Production (Vercel): **PostgreSQL** via `DATABASE_URL` — tables `pm_users`,
    `pm_projects`, `pm_tasks`, `pm_comments`, `pm_notifications`, `pm_activity`,
    `pm_invites`, `pm_password_resets`, `pm_sessions` are auto-created and seeded on first run, so data is permanent.
  - Local development: zero-setup JSON file (`data.json`) fallback when
    `DATABASE_URL` is not set.

## Run locally

```bash
npm install   # only needed for the pg driver in production
npm start     # http://localhost:3000
```

To use PostgreSQL, set the environment variable:

```bash
DATABASE_URL=postgres://user:password@host:5432/dbname npm start
```

On Vercel, add `DATABASE_URL` in **Project → Settings → Environment Variables**
(Production) and redeploy. `GET /api/health` reports which storage is active
(`"postgres"` or `"json-file"`).

For password-reset emails, also add (Production) and redeploy:

```bash
RESEND_API_KEY=re_your_resend_api_key
EMAIL_FROM=FlowBoard <onboarding@resend.dev>   # or a verified-domain sender
APP_URL=https://flowboard-pm-gray.vercel.app   # optional; defaults to request host
```

## API overview

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/auth/register` · `/api/auth/login` · `/api/auth/logout` | Authentication |
| POST | `/api/auth/forgot-password` · `/api/auth/reset-password` | Password reset (emailed link) |
| GET | `/api/dashboard` | Stats, charts data, my tasks, activity |
| GET/POST | `/api/projects` | List / create projects |
| GET/PATCH/DELETE | `/api/projects/:id` | Board data / edit / delete project |
| POST/DELETE | `/api/projects/:id/members[/:userId]` | Manage members |
| POST | `/api/projects/:id/tasks` | Create task |
| PATCH/DELETE | `/api/tasks/:id` | Update (incl. column move) / delete task |
| POST | `/api/tasks/:id/comments` | Add comment |
| GET/POST | `/api/notifications` · `/api/notifications/read` | Notifications |
| GET | `/api/admin/overview` | Admin aggregate stats only (admin only) |
| GET | `/api/templates` | Project templates |
| POST/PATCH/DELETE | `/api/projects/:id/columns[/:colId]` · `.../columns/reorder` | Custom columns + WIP limits |
| POST | `/api/projects/:id/tasks/reorder` · `.../tasks/bulk` | Card reorder / bulk actions |
| POST | `/api/projects/:id/presence` · GET `.../changes` | Presence heartbeat / board version |
| GET | `/api/projects/:id/export.csv` · `.../export.html` · `.../trash` | Export / trash |
| GET | `/api/attachments/:id` | Authenticated attachment download |
| GET/POST | `/api/cron/reminders` | Deadline reminders (Vercel Cron, `CRON_SECRET`) |
| DELETE | `/api/admin/users/:id` · `/api/admin/projects/:id` | Admin management |

## Project structure

```
server.js          Backend API + storage layer (Postgres / JSON fallback)
public/            Frontend SPA (index.html, app.js, app.css)
test/              node:test integration suite (22 tests, `npm test`)
vercel.json        Vercel config incl. daily reminders cron
```

---

Developed by **Haris Khan** · CodeAlpha Full Stack Internship

## Security notes

- Passwords are scrypt-hashed; session tokens are random, stored SHA-256-hashed
  server-side and expire after 30 days. Changing/resetting a password signs out
  other sessions.
- Login, registration, password-reset and invite endpoints are rate-limited.
- Invite links expire in 7 days, are single-use, and can only be accepted by the
  invited email address. Only the project owner can add/remove members
  or view/create/revoke invite links.
- Attachments are restricted to safe file types (images, PDF, text/CSV, Office,
  ZIP), validated server-side, and only downloadable by project members through
  an authenticated endpoint; list/board responses never include file bytes.
- Concurrent edits: mutations are serialized per instance, and task updates carry
  an optimistic version — a stale edit returns HTTP 409 instead of overwriting.
  Storage is still JSONB rows loaded per request (with expression indexes and
  diff-only writes); a fully normalized schema is future work. Security headers (CSP, frame denial, nosniff,
  no-referrer, HSTS in production) are sent on every response.
- Production never seeds demo accounts or a known admin password. On a fresh
  production database set `ADMIN_PASSWORD` in the environment (otherwise a random
  admin password is generated — use "Forgot password?" to set one). Set `APP_URL`
  to the public origin so reset/invite links never depend on request headers.
