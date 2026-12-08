# Installation and demonstration

## Existing Windows installation (verified workflow)

Keep `D:\CommerceIQ` and its existing PostgreSQL database intact. No reset is needed. Start PostgreSQL in Services (`services.msc`). Confirm connectivity with `Test-NetConnection localhost -Port 5432`. Stop previous CommerceIQ processes before using START.ps1; it checks for occupied ports.

```powershell
cd D:\CommerceIQ\backend
npm run build
cd D:\CommerceIQ
powershell -NoProfile -ExecutionPolicy Bypass -File .\START.ps1
```

Health checks: `Invoke-RestMethod http://localhost:3000/api/health`, `Invoke-RestMethod http://localhost:3000/api/health/database`, `Invoke-RestMethod http://127.0.0.1:8000/health`. Frontend: http://localhost:5173. If startup fails, check the first backend error and database service rather than resetting the database.

## New checkout — setup requirements, not an independently verified clean install

Clone using authorized GitHub access. Install Node.js, PostgreSQL and compatible Python. For frontend/backend run `npm ci` if lock files exist or `npm install` otherwise. In `ai-service`, run `py -3.11 -m venv .venv` (or use the installed compatible Python version) and `& .\.venv\Scripts\python.exe -m pip install -r requirements.txt`.

Create a separate development database; never import personal/QA account data into the submission. Verify `database/schema.sql` and `database/seed.sql` are real executable scripts, not old stubs, before using them. The archived consolidated release depends on a base schema and additive TypeORM migrations; a clean initialization has not been verified. Do not enable synchronization or execute an old installer blindly. Provide a tested schema-only setup to the evaluator or demonstrate the existing local database. The final repository is the authority for current setup.

Create local `.env` files from examples. Backend keys used by supplied code: PORT=3000, FRONTEND_URL=http://localhost:5173, DB_HOST=localhost, DB_PORT=5432, DB_USERNAME, DB_PASSWORD, DB_NAME, JWT_SECRET, AI_SERVICE_URL=http://localhost:8000, SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM. Enter private values locally. `BOOTSTRAP_ADMIN_EMAIL` / `BOOTSTRAP_ADMIN_PASSWORD` are for one-time admin creation on an initialized empty database only; remove them after bootstrap. Frontend: VITE_API_URL=http://localhost:3000/api. Never upload real values.

## 6-minute demonstration

1. Start services and show health endpoints. Sign in using an existing demo account.
2. Super Admin: show store/supplier approval and role separation.
3. Business Owner: show approved store, catalog, inventory, orders and stock movement.
4. Demonstrate order cancellation and stock restoration with a clearly labeled demo product (not real data).
5. Supplier and buyer: show listing, chat, quote and purchase-order conversion; use separate browser profiles if needed.
6. Show analytics and printable PDF. Explain zero revenue if no delivered orders exist. Show audit history and mobile navigation.
7. Explain forecasting input, algorithm, output and synthetic holdout evaluation. Use QA evidence if the live store lacks qualifying history.

## Before sharing

Confirm committed examples, SQL, Postman variables and documentation contain no credentials or private records. Private repository: grant the instructor authorized access if required. Verify teacher-specific group details and submission format.
