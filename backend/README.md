# AgriMart API

FastAPI backend for AgriMart — online store for agricultural products sold by one farmer.

Built to match Istiak's frontend (`Istiak---FrontEnd` branch) exactly:

| Frontend call | Backend |
|---|---|
| `POST /auth/register` `{name, email, password}` | `POST /auth/register` → 201, always creates a **customer** |
| `POST /auth/login` `{email, password}` (JSON) | `POST /auth/login` → `{access_token, token_type: "bearer", role}` |
| `GET /auth/me` with `Authorization: Bearer <token>` | `GET /auth/me` → user info |
| `GET /health` | `GET /health` → `{"status": "ok", "app": "AgriMart API"}` |

Also included as aliases: `POST /auth/login-json` (same as `/auth/login`) and `POST /auth/login-form` (OAuth2 form, for Swagger /docs).

## Fixes vs the old backend

1. **Login is JSON now.** The old backend's `/auth/login` expected a form, but the frontend sends JSON, so login would always fail. Here `/auth/login` is JSON.
2. **CORS is on.** Set `CORS_ORIGINS` in `.env` to your Vercel URL, otherwise the deployed frontend cannot call this API.
3. **Register cannot make an admin.** The old backend took `role` from the request, so anyone could register as the seller. Here register always creates a customer. Make the seller with `scripts/create_admin.py` below.

## Run locally

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# Mac/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload
```

API: http://localhost:8000 — docs: http://localhost:8000/docs — health: http://localhost:8000/health

Frontend (in another terminal, from Istiak's branch):
```bash
npm install
npm run dev
# then open http://localhost:3000
# it talks to this API by default (NEXT_PUBLIC_API_URL is unset)
```

## Create the seller (admin)

```bash
cd backend
python scripts/create_admin.py "Seller Name" seller@example.com "password123"
```

Log in with that account and the frontend home page will show "Seller dashboard".

## Run tests

```bash
cd backend
python -m pytest tests/ -v
```

## Deploy online

### 1. Backend on Render (free)
- Create a **PostgreSQL** database on Render first, copy its Internal/External Database URL.
- New **Web Service** → connect the GitHub repo → branch with this backend → Root Directory: `backend`
- Build Command: `pip install -r requirements.txt`
- Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Environment variables:
  - `DATABASE_URL` = your Render Postgres URL (must start with `postgresql+psycopg://`)
  - `SECRET_KEY` = a long random string, e.g. from `python -c "import secrets; print(secrets.token_urlsafe(32))"`
  - `CORS_ORIGINS` = `https://YOUR-FRONTEND.vercel.app`
- Deploy, then check `https://YOUR-BACKEND.onrender.com/health` and `/docs`.

Note: Render free services sleep after inactivity, so the first request can take ~30-60 seconds.

### 2. Frontend on Vercel
- Import the same repo → branch `Istiak---FrontEnd` → Framework: Next.js
- Environment variable: `NEXT_PUBLIC_API_URL` = `https://YOUR-BACKEND.onrender.com` (no trailing slash)
- Deploy.

## Files

```
backend/
  app/
    main.py          # FastAPI app, CORS, /health, router
    config.py        # Settings from .env (DATABASE_URL, SECRET_KEY, CORS_ORIGINS)
    database.py      # SQLAlchemy engine/session (SQLite locally, Postgres online)
    models.py        # User table (admin = seller, customer = buyer)
    schemas.py       # UserCreate / UserLogin / UserOut / Token
    security.py      # bcrypt passwords, JWT HS256
    dependencies.py  # get_current_user, get_current_admin
    routers/auth.py  # /auth/register, /auth/login, /auth/login-json,
                     # /auth/login-form, /auth/me
  scripts/create_admin.py
  tests/test_auth.py
  requirements.txt
  Dockerfile
  .env.example
```

## Next step

When Istiak adds product / cart / order pages to the frontend, add matching routers here (`products.py`, `cart.py`, `orders.py`) using the same `get_current_user` / `get_current_admin` pattern. The `User` model and auth are already in place for that.
