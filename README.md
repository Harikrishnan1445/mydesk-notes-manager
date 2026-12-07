# MyDesk – Personal Notes Manager

A personal notes web app with a user-facing workspace and an admin panel.
Built for the **CN System Task – Personal Notes Manager**.

- **Live app:** _<paste your Render link here>_
- **Source code:** _<paste your GitHub link here>_

## Demo logins

| Role | Email | Password |
|---|---|---|
| Admin | _<admin email>_ | _<admin password>_ |
| User | Register a new account on the sign-up page | – |

> The live app runs on a free host. If it has been idle, the first page load can take about a minute while it wakes up.

## Features

**User app** (follows the Figma design)
- Register, log in, "Remember me for 30 days", log out
- Dashboard: greeting, 5 most recent notes, total notes, notes created in the last 7 days, empty state
- My Notes: create, edit, delete (with confirmation), search by title/description, sort, grid and list views, empty and no-results states
- My Account: edit name and email, change password, profile photo with crop and zoom

**Admin panel** (`/admin`, admin accounts only)
- Dashboard: total / active / blocked users, total notes, activity in the last 7 days with a chart, newest users and notes
- Users: search, filter by active/blocked, block / unblock, delete user (with their notes), jump to a user's notes
- Notes: all notes across users, search, sort, view full note, delete
- Admin's own My Account page

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, React Router, plain CSS, lucide icons |
| Backend | Python, FastAPI, SQLAlchemy, JWT (PyJWT), bcrypt |
| Database | SQLite for local development, PostgreSQL in production |
| Deployment | Docker (single container serves the API and the built React app) |

## Run locally

Requirements: Python 3.10+ and Node 18+.

**Backend** (terminal 1)
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate          # Mac/Linux: source .venv/bin/activate
python -m pip install -r requirements.txt
copy .env.example .env          # Mac/Linux: cp .env.example .env
python -m uvicorn app.main:app --reload
```
API docs: http://localhost:8000/docs · Tests: `python -m pytest`

**Frontend** (terminal 2)
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173 (requests to `/api` are proxied to the backend).

The admin account is created on first start from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `backend/.env`.

## Environment variables

| Variable | Purpose |
|---|---|
| `SECRET_KEY` | Signs login tokens. Use a long random value in production |
| `DATABASE_URL` | `sqlite:///./mydesk.db` locally, or a PostgreSQL URL in production |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | Admin account created automatically if missing |
| `CORS_ORIGINS` | Only needed if the frontend is hosted on a different domain |

## Deploy (Render + Docker)

1. Push this repo to GitHub.
2. Render → **New → PostgreSQL** (free). Copy its **Internal Database URL**.
3. Render → **New → Web Service** → pick this repo. Render finds the `Dockerfile` in the repo root. Choose the free instance type.
4. Add the environment variables above (`SECRET_KEY`, `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`).
5. Deploy, then open the service URL.

## Project structure

```
backend/   FastAPI app (app/routers: auth, notes, account, admin), tests
frontend/  React app (src/pages, src/components, src/pages/admin)
Dockerfile Builds the React app, then packages it with the API
```

## API overview

| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| Notes | `GET/POST /api/notes`, `GET /api/notes/stats`, `GET/PUT/DELETE /api/notes/{id}` |
| Account | `GET/PUT /api/account`, `POST /api/account/password`, `POST /api/account/avatar` |
| Admin | `GET /api/admin/stats`, `/api/admin/users`, `/api/admin/notes` (+ block, delete) |

## Known limitations

- "Forgot password" has no email flow (the Figma has no screen for it); it shows a contact-support message.
