# AgriMart API

FastAPI backend for AgriMart — online store for agricultural products sold by one farmer.

Built to match Istiak's frontend (`Istiak---FrontEnd` branch) exactly:

| Frontend call | Backend |
|---|---|
| `POST /auth/register` `{full_name, email, password}` | `POST /auth/register` → 201, always creates a **customer** |
| `POST /auth/login` `{email, password}` (JSON) | `POST /auth/login` → `{access_token, token_type: "bearer", role}` |
| `GET /auth/me` with `Authorization: Bearer <token>` | `GET /auth/me` → user info |
| `GET /health` | `GET /health` → `{"status": "ok", "app": "AgriMart API"}` |

Also included as aliases: `POST /auth/login-json` (same as `/auth/login`) and `POST /auth/login-form` (OAuth2 form, for Swagger /docs).

## Fixes vs the old backend

1. **Login is JSON now.** The old backend's `/auth/login` expected a form, but the frontend sends JSON, so login would always fail. Here `/auth/login` is JSON.
2. **CORS is on.** The frontend runs on `http://localhost:3000`, which is already allowed in `.env`.
3. **Register cannot make an admin.** The old backend took `role` from the request, so anyone could register as the seller. Here register always creates a customer. Make the seller with `scripts/create_admin.py` below.

## Run locally (XAMPP MySQL only)

The database is XAMPP MySQL. There is no PostgreSQL in this project.

1. Open XAMPP Control Panel and Start **MySQL** (Apache is not needed for this backend).
2. Open http://localhost/phpmyadmin, create a database named `agrimart`.
3. Run the backend:

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# Mac/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload
```

`.env` already points at XAMPP MySQL (`DATABASE_URL=mysql://root:@localhost:3306/agrimart` — XAMPP's default MySQL user is `root` with no password; if you set a password, use `mysql://root:YOUR_PASSWORD@localhost:3306/agrimart`). The tables are created automatically on startup.

API: http://localhost:8000 — docs: http://localhost:8000/docs — health: http://localhost:8000/health

Full step-by-step guide: see [XAMPP.md](XAMPP.md).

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

Or seed the demo seller (Abu Rayhan, `seller@agrimart.com` / `seller123`) plus
8 sample products in one go:

```bash
cd backend
python scripts/seed_demo.py
```

## Run tests

```bash
cd backend
python -m pytest tests/ -v
```

## API (beyond auth)

Auth: `POST /auth/register`, `POST /auth/login` (JSON), `POST /auth/login-json`,
`POST /auth/login-form`, `GET /auth/me`, `POST /auth/change-password`
`{current_password, new_password}`, `PUT /users/me` `{name, phone, address}`.

Products (public read, seller write):

| Method | Path | Who | Notes |
|---|---|---|---|
| GET | `/products?search=&category=` | anyone | only products on sale (`is_active`) |
| GET | `/products/{id}` | anyone | |
| POST | `/products` | seller | `{name, category, price, unit, stock, description?, image_url?}` |
| PUT | `/products/{id}` | seller | partial update |
| DELETE | `/products/{id}` | seller | hard delete |

Categories: Grains, Vegetables, Fruits, Seeds, Fertilizer, Oils, Dairy, Spices.

Cart (logged-in customer):

| Method | Path | Notes |
|---|---|---|
| GET | `/cart` | `{items: [{id, product_id, name, price, image_url, quantity, subtotal}], total}` |
| POST | `/cart/items` | `{product_id, quantity}` — adds or increases; 400 if over stock |
| PUT | `/cart/items/{id}` | `{quantity}` — 0 removes the item |
| DELETE | `/cart/items/{id}` | |
| DELETE | `/cart` | clear all |

Orders:

| Method | Path | Who | Notes |
|---|---|---|---|
| POST | `/orders` | customer | `{address, phone, payment_method: "cod"}` — builds from the cart, decrements stock, clears the cart |
| GET | `/orders/me` | customer | own orders, newest first |
| GET | `/orders` | seller | all orders, newest first |
| GET | `/orders/{id}` | owner or seller | |
| PATCH | `/orders/{id}/status` | seller | `{status}` — Pending / Processing / Shipped / Delivered / Cancelled |

Payment is cash on delivery (`"cod"`) for now — no payment gateway yet.

## Deploy online

Not set up. This project runs locally on XAMPP MySQL only — no online database, no Render, no PostgreSQL.

## Files

```
backend/
  app/
    main.py          # FastAPI app, CORS, /health, router
    config.py        # Settings from .env (DATABASE_URL, SECRET_KEY, CORS_ORIGINS)
    database.py      # SQLAlchemy engine/session (XAMPP MySQL)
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
