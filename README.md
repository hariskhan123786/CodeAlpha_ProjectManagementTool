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
- **Kanban board** — To Do / In Progress / Review / Done columns with drag-and-drop
  (touch drag handle + tap-to-move on mobile), search + priority / assignee / label /
  due-date filters, sorting, assignee avatars on every card
- **Tasks** — create / edit / delete, assignee, priority (High/Medium/Low), due dates
  with overdue highlighting, labels, **subtasks** (assignee + due date each) and
  **file attachments** (up to 8 files, ~3 MB each, downloadable by members)
- **Comments** on every task, **full activity history** per project (search + type
  filter) and on the dashboard
- **Email invites** — secure invite links (7-day expiry) generated per project;
  accepting after sign-in / registration joins the project automatically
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
| GET | `/api/admin/overview` | Admin stats (admin only) |
| DELETE | `/api/admin/users/:id` · `/api/admin/projects/:id` | Admin management |

## Project structure

```
server.js          Backend API + storage layer (Postgres / JSON fallback)
public/index.html  Frontend SPA (landing, auth, dashboard, board, admin)
vercel.json        Vercel deployment config (Node server preset)
```

---

Developed by **Haris Khan** · CodeAlpha Full Stack Internship

## Security notes

- Passwords are scrypt-hashed; session tokens are random, stored SHA-256-hashed
  server-side and expire after 30 days. Changing/resetting a password signs out
  other sessions.
- Login, registration, password-reset and invite endpoints are rate-limited.
- Invite links expire in 7 days, are single-use, and can only be accepted by the
  invited email address. Only the project owner (or admin) can add/remove members
  or view/create/revoke invite links.
- Attachments are restricted to safe file types (images, PDF, text/CSV, Office,
  ZIP) and validated server-side. Security headers (CSP, frame denial, nosniff,
  no-referrer, HSTS in production) are sent on every response.
- Production never seeds demo accounts or a known admin password. On a fresh
  production database set `ADMIN_PASSWORD` in the environment (otherwise a random
  admin password is generated — use "Forgot password?" to set one). Set `APP_URL`
  to the public origin so reset/invite links never depend on request headers.
