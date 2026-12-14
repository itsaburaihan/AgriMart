This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
# AgriMart

Online store for agricultural products sold by one farmer. Customers can
browse products, add them to the cart and order with Cash on Delivery.
The seller manages products and orders from a separate seller panel.

**Live site:** https://agrimart-kohl.vercel.app
**Backend API:** https://agrimart-api-233y.onrender.com/health

> Note: the backend runs on a free plan and sleeps after ~15 minutes of
> no traffic, so the first load can take about a minute.

## Team

| Member | Role |
| --- | --- |
| Abu Rayhan | Integration — repository, merging branches, Jira |
| Md. Shohanur Rahman | Backend — FastAPI, database, API |
| Md Istiak Ahmed | Frontend — Next.js UI |

## Tech stack

- **Frontend:** Next.js (React, TypeScript) — hosted on Vercel
- **Backend:** FastAPI (Python) — hosted on Render
- **Database:** MySQL — TiDB Cloud online, XAMPP MySQL for local development

## Features

- Customer registration and login (one login page for customer and seller)
- Product browsing with search and category filter, product detail pages
- Cart with quantity update, checkout with Cash on Delivery
- Customer dashboard, order history and profile
- Seller panel: dashboard, product add/edit/delete, order status management
- The seller never sees the customer storefront; sellers go straight to
  their panel after login

## Run locally

### Backend

Start MySQL in XAMPP, create a database named `agrimart` in phpMyAdmin,
then:

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate        # Windows
pip install -r requirements.txt
copy .env.example .env
python scripts/seed_demo.py   # creates the seller + sample products
uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
npm install
npm run dev
```

Open http://localhost:3000. The frontend talks to the backend at
http://localhost:8000 by default (`NEXT_PUBLIC_API_URL` to change it).

## Branches

- `main` — integrated, working version
- `Shohan-BackEnd` — backend work
- `Istiak-FrontEnd` — frontend work
