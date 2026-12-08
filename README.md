# AguaVita Water Refilling Station Delivery System

AguaVita is a water refilling station delivery and management system with a separated REST API and web application:

- `backend/` — Express API, MongoDB, and Mongoose
- `frontend/` — React single-page application built with Vite

## Features

- **Authentication** — JWT-based auth with Owner, Staff, Rider, and Customer roles
- **Orders** — Create, track, and manage water refill orders
- **Deliveries** — Assign riders, track delivery status, manage routes
- **Customers** — Customer management with balances and container deposits
- **Gallons & Stock** — Product inventory and stock movement tracking
- **Payments** — Record payments and track outstanding balances
- **Deposits** — Container deposit tracking and refunds
- **Routes** — Delivery route management with rider assignment
- **Riders** — Rider management and availability tracking
- **Reports** — Order volume, collections, and route performance analytics
- **Settings** — System configuration and station settings

## Requirements

- Node.js 18 or newer
- npm
- MongoDB (Atlas or local)

## Setup

```powershell
npm run setup
Copy-Item .\backend\.env.example .\backend\.env
Copy-Item .\frontend\.env.example .\frontend\.env
```

Configure `backend/.env` with your Supabase project URL, anon key, service-role key, and a private JWT secret. The URL and keys are available in your Supabase project's API settings; keep the service-role key private. The frontend needs `VITE_API_URL` pointing to the backend.

Set `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` in `backend/.env` to create the owner login; the password must be at least 12 characters. The backend ensures this account exists on startup and synchronizes its password and owner role to these configured values. Keep this file private and use a unique password.

Before starting the backend, apply the SQL files in `supabase/migrations/` to the Supabase database using the Supabase SQL Editor or CLI. The user migrations add the email and password-hash columns required by login; `20261203201500_add_order_payment_fields.sql` adds the order payment balance/status fields and backfills existing payment totals from the payments table.

Seed the database:

```powershell
npm --prefix backend run seed
```

## Development

```powershell
npm --prefix backend run dev
npm --prefix frontend run dev
```

The API listens on port 5000 and the frontend on port 5173 by default.
