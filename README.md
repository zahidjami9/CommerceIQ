# CommerceIQ
AI-powered multi-store e-commerce operations, inventory and demand intelligence platform.

## Status: Phase 1 — project scaffold and connection test
The frontend and backend starter configuration and a health endpoint are provided. Business modules, database entities, authentication, AI and tests are named placeholders, not completed features. No database or AI connection is attempted yet.

## Prerequisites
Node.js 22 LTS or a compatible supported newer version, npm, Git and VS Code. PostgreSQL and Python will be configured in later phases.

## Start the backend (Terminal 1)
```powershell
cd backend
npm install
Copy-Item .env.example .env
npm run start:dev
```
Open http://localhost:3000/api/health in the browser. Expected: a JSON response with status `ok` and service `CommerceIQ API`.

## Start the frontend (Terminal 2, from the CommerceIQ root)
```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```
Open http://localhost:5173. The screen should report `API connected` once the backend is reachable. The frontend deliberately requests the health endpoint, not a database query.

For Bash, use `cp .env.example .env` instead of `Copy-Item`. If port 5173 or 3000 is already in use, stop the other application or adjust the corresponding port, frontend URL and allowed CORS origin consistently.

## Development order
1. Verify starter apps and initialize Git.
2. Configure PostgreSQL and TypeORM; implement entities, migrations and seed data.
3. Implement authentication, roles and store-scoped authorization.
4. Build products, inventory, customers, orders, suppliers and procurement.
5. Implement analytics, reports, notifications, QR codes and audit logs.
6. Train and evaluate the local demand forecasting model and integrate its API.
7. Complete end-to-end testing, documentation and viva preparation.

## Design decisions
React + TypeScript, Redux Toolkit, React Router, Tailwind CSS, NestJS, PostgreSQL + TypeORM, Python + FastAPI + scikit-learn. Business data is store-scoped. The proposed AI model is Random Forest Regression. Optional integrations are deferred until the core works.

The scaffold does not contain real credentials, paid API keys, installed dependencies, or completed business features. All `.env.example` values are local development examples. Do not commit `.env`.
