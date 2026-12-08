# CommerceIQ

**AI-Powered Multi-Store E-Commerce Operations, Inventory and Demand Intelligence Platform**

Full Stack Web Development Lab (CS-301L) · Air University, Islamabad · December 2026.

CommerceIQ is a local-development multi-tenant B2B commerce operations platform. It connects business owners and store staff with approved wholesale suppliers while keeping tenant data separated. The existing demand forecasting service satisfies the Full Stack AI component; additional AI Lab work is outside this submission.

## Features

- Email OTP verification, password recovery, JWT authentication and role-based access.
- Store creation and Super Admin approval/rejection, team invitations and notifications.
- Product categories, catalog, inventory movements, image upload and QR labels.
- Customers, sales orders, invoices, stock deduction and cancellation restoration.
- Supplier verification, wholesale listings, marketplace search, authenticated WebSocket messaging, quotation and counter-offer, purchase-order conversion and receipt.
- Analytics, printable PDF reports, CSV export interface, dark/light mode, responsive navigation and audit history.
- Python-based demand forecasting, reorder suggestions and supplier matching.

## Architecture

| Layer | Technology | Local port |
|---|---|---:|
| Frontend | React, TypeScript, Redux Toolkit, React Router, Vite, Recharts, Tailwind CSS | 5173 |
| Backend | NestJS, TypeScript, REST, JWT, WebSockets, TypeORM | 3000 |
| Database | PostgreSQL | 5432 |
| AI service | Python, FastAPI, scikit-learn | 8000 |

![Architecture](docs/diagrams/01_Architecture.png)

## Repository

```text
frontend/      React UI
backend/       NestJS API, entities, guards, migrations
ai-service/    FastAPI and forecasting
database/      Database resources (verify contents before using)
docs/          Report, diagrams, presentation and QA evidence
postman/       API collections
scripts/       Local utilities
START.ps1      Launch existing local installation
```

## Run the tested Windows installation

1. Install Node.js 20+ (the tested machine used Node 24), PostgreSQL and a compatible Python version (3.11 or 3.12 recommended for these dependencies). Start the PostgreSQL service.
2. Keep the existing `commerceiq` database and its private configuration. A new clone requires the base schema and migration setup before startup; the older release installer is an in-place update, not a verified fresh-database installer. See [installation guide](docs/Installation_and_Demo.md).
3. If dependencies need reinstalling, run `npm ci` in each Node application if a package-lock is present, otherwise `npm install`. Create `ai-service/.venv` and install `requirements.txt` if missing.
4. Configure private `backend/.env` and `frontend/.env` using their examples. Do not commit real credentials.
5. Build the backend: `cd D:\CommerceIQ\backend; npm run build`. From the root, launch:

```powershell
cd D:\CommerceIQ
powershell -NoProfile -ExecutionPolicy Bypass -File .\START.ps1
```

6. Open http://localhost:5173. Confirm API health at http://localhost:3000/api/health, database at http://localhost:3000/api/health/database, and Python at http://127.0.0.1:8000/health.

## Security

Never commit `.env`, real SMTP credentials, JWT secrets, passwords, database dumps, uploaded customer media, or access tokens. Examples and Postman variables must remain placeholders. Role checks and store membership are enforced by the API; hiding UI links alone is not authorization. PostgreSQL schema synchronization is disabled in the final migration-based configuration.

## Validation status (8 December 2026)

37/42 consolidated QA cases fully passed. Five broader browser cases remain partially verified (29, 36, 38, 40, 41). The confirmed sidebar keyboard defect was repaired and retested successfully on Dashboard and Products at 390 CSS px. PDF export opened successfully. CSV contents, non-zero browser charts, exhaustive theme and responsive coverage, full accessibility and network traces remain unverified. No confirmed unresolved defect is recorded in the supplied evidence; this is not a production security certification.

Automated QA verified cross-tenant authorization, employee API permissions, image persistence, simultaneous WebSocket messaging and integrated demand forecasts on synthetic data. Forecasting on 90 days of synthetic history produced MAE 2.5478 and RMSE 3.5918 versus moving-average MAE 3.9286 and RMSE 5.3496. These are one-step chronological holdout errors, not guaranteed real-world accuracy.

## Submission documents

- [Project report (PDF)](docs/CommerceIQ_Full_Stack_Report.pdf)
- [Presentation](docs/CommerceIQ_Presentation.pptx)
- [Installation and demonstration guide](docs/Installation_and_Demo.md)
- [Viva preparation](docs/Viva_Guide.md)
- [QA evidence](docs/evidence/)
- [API demo collection](postman/CommerceIQ_Final_Demo.postman_collection.json)

Repository: https://github.com/zahidjami9/CommerceIQ. Baseline source commit reported by the student: `7365f62`. Documentation was prepared against supplied release archives and QA evidence; compare it with the current checkout before submission.
