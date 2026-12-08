# Run AgriMart backend with XAMPP MySQL (Windows)

No card, no Render, no Postgres. XAMPP gives you MySQL on your own PC.

## 1. Start MySQL in XAMPP

1. Open **XAMPP Control Panel**.
2. Click **Start** next to **MySQL**. (Apache is not needed for this backend.)
3. Click **Admin** next to MySQL — phpMyAdmin opens at http://localhost/phpmyadmin
4. Click **Databases**, type `agrimart` in "Create database", click **Create**.

## 2. Point the backend at MySQL

In `backend/.env` (copy from `.env.example` if you don't have one), use this line:

```
DATABASE_URL=mysql://root:@localhost:3306/agrimart
```

XAMPP's default MySQL user is `root` with **no password**. If you set a
password in phpMyAdmin, use `mysql://root:YOUR_PASSWORD@localhost:3306/agrimart`.

Keep `SECRET_KEY` as a long random string and `CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000`.

## 3. Run the backend

```cmd
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Open http://localhost:8000/health — it should show `{"status":"ok","app":"AgriMart API"}`.
The `users` table is created automatically on startup.

## 4. Run the frontend (Istiak's branch)

In another terminal:

```cmd
npm install
npm run dev
```

Open http://localhost:3000 — register, log in, and log out. The frontend
talks to this API by default.

## 5. Make the seller (admin) account

Register only creates customers. To make the seller:

```cmd
cd backend
python scripts/create_admin.py "Seller Name" seller@example.com "password123"
```

Log in with that account and the home page shows "Seller dashboard".

## Notes

- The backend needs `pymysql` (already in `requirements.txt`) to talk to MySQL.
- The frontend register page sends `full_name` — the backend accepts both
  `full_name` and `name`, so register works.
- Your data lives in XAMPP MySQL on your PC. It stays there when you stop
  and restart XAMPP. It is NOT online — nobody else can reach it until you
  deploy the backend somewhere public.
