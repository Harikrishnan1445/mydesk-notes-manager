# MyDesk – Backend (FastAPI)

## Run locally
```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env             # Windows: copy .env.example .env
uvicorn app.main:app --reload
```
- API docs (try every endpoint): http://localhost:8000/docs
- The admin account from `.env` (ADMIN_EMAIL / ADMIN_PASSWORD) is created on first start.
- Tests: `pytest`

## Endpoints
| Area | Method + path |
|---|---|
| Auth | `POST /api/auth/register`, `POST /api/auth/login` (`remember_me`), `GET /api/auth/me` |
| Notes | `GET /api/notes?search=&sort=newest\|oldest\|title&page=&page_size=`, `GET /api/notes/stats`, `POST /api/notes`, `GET/PUT/DELETE /api/notes/{id}` |
| Account | `GET/PUT /api/account`, `POST /api/account/password`, `POST /api/account/avatar` (multipart `file`) |
| Admin | `GET /api/admin/stats`, `GET /api/admin/users`, `GET /api/admin/users/{id}`, `PATCH /api/admin/users/{id}/status`, `DELETE /api/admin/users/{id}`, `GET /api/admin/notes`, `GET/DELETE /api/admin/notes/{id}` |

Send the token as `Authorization: Bearer <token>`.
