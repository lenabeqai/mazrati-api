# Mazrati (Farm Trackers) API

REST API for a farm-management app. Owners register their farms and trees, a background job creates a daily check task for every tree, farmers complete each task by uploading a photo, and everyone gets in-app notifications.

Built as a real client project and now kept as a portfolio project.

- **Web app:** [mazrati-web](https://github.com/lenabeqai/mazrati-web) (Angular, English and Arabic) — live at https://mazrati-web.netlify.app
- **Live API:** https://mazrati-api.onrender.com (free hosting: the server sleeps when idle, so the first request can take about a minute)

**Stack:** Node.js, Express 5, PostgreSQL (Supabase), JWT, bcrypt, multer, node-cron.

```
Angular web app (Netlify)  ──HTTPS + JWT──▶  Express API (Render)  ──SQL (pooled)──▶  PostgreSQL (Supabase)
                                                   │
                                                   └─ daily job (node-cron): one task per healthy tree
```

## Features

- Login only, no public sign-up. An admin creates every user.
- Four roles with different permissions (table below).
- Farms, trees (with a photo), and the users who work on each farm.
- A daily job creates one check task per healthy tree and assigns it to a farmer of that farm.
- Owners and engineers can also assign tasks by hand, including one task for several trees.
- Farmers complete a task by uploading a photo and a note.
- Tree history with photos, dashboards for admin and owner, notifications.

## Roles

| Role | Can do |
|------|--------|
| ADMIN | Manage users, create farms, see every farm and dashboard |
| OWNER | Manage their own farms: trees, farm members, tasks, dashboard |
| ENGINEER | Manage trees and assign tasks on farms they belong to |
| FARMER | See and complete only the tasks assigned to them |

The farm is always taken from the database record (the tree or task), never from what the client sends, so one owner cannot act on another owner's farm.

## API overview

All routes are under `/api` and need a JWT (`Authorization: Bearer <token>`) except `POST /api/auth/login`.

| Area | Base path |
|------|-----------|
| Auth and users | `/api/auth` |
| Farms | `/api/farms` |
| Farm members | `/api/farmusers` |
| Trees and tree history | `/api/tree` |
| Tasks | `/api/task` |
| Task photos | `/api/images` |
| Notifications | `/api/notifications` |
| Dashboards | `/api/dashboard` |

## Run it locally

Requires Node.js 20 or newer and a PostgreSQL database (a free [Supabase](https://supabase.com) project works).

```powershell
npm install
copy .env.example .env      # then fill it in (see below)
```

1. Create the tables: run `src/db/schema.sql` in the Supabase SQL editor (or `psql "$DATABASE_URL" -f src/db/schema.sql`), then the file in `src/db/migrations/`.
2. Create your first admin (PowerShell):
   ```powershell
   $env:ADMIN_PASSWORD = 'a-long-password'
   npm run create-admin -- "Your Name" you@example.com
   Remove-Item Env:ADMIN_PASSWORD
   ```
3. Start the server:
   ```powershell
   npm run dev
   ```
   It listens on http://localhost:3000.

### Environment variables

| Variable | Meaning |
|----------|---------|
| `DATABASE_URL` | PostgreSQL connection string. With Supabase on a host that has no IPv6 (for example Render's free plan), use the **Session pooler** string. |
| `JWT_SECRET` | Long random secret used to sign tokens. The server refuses to start without it. |
| `CORS_ORIGINS` | Comma-separated list of web app addresses allowed to call the API, for example `https://mazrati-web.netlify.app` (no trailing slash). `http://localhost:4200` is always allowed. |
| `RUN_DAILY_JOB` | `true` on **one** server only, to switch the daily task job on. |
| `JOB_TIMEZONE` | Time zone of the daily job, for example `Asia/Dubai`. |
| `UPLOADS_DIR` | Optional folder for uploaded photos. |

Never commit `.env`. It is listed in `.gitignore`; `.env.example` shows the names only.

## Tests

```powershell
npm test
```

Unit tests (with a fake database) check the permission rules, for example that a farmer cannot update another farmer's task, an owner cannot touch another owner's farm, and only an admin can create users. They need Node.js 22.3 or newer.

## Deploy (free)

- **Database:** a Supabase project. Run `schema.sql` and the migration, and copy the **Session pooler** connection string.
- **API:** a Render free web service from this repository. Build command `npm install`, start command `npm start`, and set the environment variables above.
- **Web app:** see the [mazrati-web](https://github.com/lenabeqai/mazrati-web) README (Netlify).

## Design decisions

- **Idempotent daily job.** One transaction per farm, a PostgreSQL advisory lock, and a `last_task_date` check mean that running it twice, or on two servers, creates nothing new.
- **Permissions are enforced on the server.** A middleware (`canManageFarm`) resolves the farm from the database record and checks the user's role in that farm. Farmers can only touch tasks assigned to them. The web app's route guard is only for user experience.
- **Safe errors.** Controllers log the real error on the server and send a short generic message, so database details never reach the client.
- **Parameterized queries and transactions** everywhere data is written, and a role whitelist on user changes.
- **Uploads.** The file extension comes from the verified image type, not from the filename, and photos are served with `X-Content-Type-Options: nosniff`.
- **Indexes chosen with measurements.** Tested on 1.2 million tasks: the tree history query went from about 59 ms to 0.15 ms, a farmer's task list from 46 ms to 0.02 ms, and the unread-notification counter from 16.5 ms to 0.01 ms. A first version of two indexes was wrong (a GIN index is used by `@>`, not by `= ANY(...)`) and was fixed after reading the query plans.
- **JWT** expires after one day. The web app keeps it in `localStorage`, a known trade-off; an `httpOnly` cookie with CSRF protection would be the next step for production.

## Known limits

- "Tasks by farm" reads many tasks to find a farm's newest ten (about 100 ms at 1.2 million tasks). The fix is a `farm_id` column on `tasks`.
- Multi-tree tasks use an array column; a `task_trees` join table would be cleaner.
- No rate limiting or `helmet` yet.
- Photos are stored on local disk, so on the free demo server they are deleted when the server restarts. For real use, store them in object storage (Supabase Storage, S3, Cloudinary).
- On the free plan the server sleeps when idle, so the daily job only runs while the server is awake.
