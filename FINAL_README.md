# CommerceIQ — consolidated submission candidate

This package combines the supplied phases and admin UI patch. It is an in-place update for the **existing** D:\CommerceIQ installation, not a clean-database installer. The original 17-table schema must already exist; the three existing migrations add tenancy, approvals and marketplace tables. No passwords or actual database data are packaged. Do not replace .env or delete your database.

## Install
1. Stop the three CommerceIQ servers (Ctrl+C). Extract this package outside D:\CommerceIQ.
2. Open PowerShell inside the extracted folder. Run `powershell -NoProfile -ExecutionPolicy Bypass -File .\INSTALL_FINAL.ps1`.
3. Supply PostgreSQL password if pg_dump prompts. Backup is required; if pg_dump is not on PATH, add the existing PostgreSQL bin directory to PATH. The installer backs up replaced files, checks dependencies, builds both apps, checks Python and runs its unit tests, then starts all three servers. It restores replaced source files if builds fail, but does not roll back installed dependency changes. No schema synchronization is enabled. Migrations run at backend startup; the backup can be used if migration recovery is needed. Never restore a dump over valuable data without checking it.
4. Open http://localhost:5173. Existing admin credentials remain unchanged. Do not execute the earlier admin reset script.

## Automated testing (once all three services are ready)
Open PowerShell at D:\CommerceIQ. Run:
`powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\TEST.ps1`
This is a non-database-mutating smoke test. For a full demo test:
`powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\TEST.ps1 -Demo`
Enter existing admin credentials privately. Demo mode creates five unique test accounts (two owners, one supplier, one manager and one staff), an isolated DEMO business/store, approvals, a product, inventory, customer, orders, procurement, marketplace listings, private messages and notifications. It deliberately backdates only its own newly created demo product and delivered orders to synthesize history, then requests an integrated forecast. Test records remain in the database; no existing records are deleted or reset. Use a local development database only. Demo supplier listings are visible to approved buyers in that local database. The run stops at the first failure and saves `CommerceIQ-Test-Report.json` with no credentials or tokens. Rate limits may require starting a new run after a minute if signup fails due to HTTP 429.

## Restart
Stop all three services, then `powershell -NoProfile -ExecutionPolicy Bypass -File .\START.ps1`.

## Scope / verification
- React + Redux + Router + Recharts; NestJS + JWT + DTO validation + PostgreSQL + TypeORM; Python FastAPI + Random Forest.
- Store approval, role separation, supplier approvals, supplier catalog, buyer-supplier messaging, stock movements, sales, procurement, analytics, notifications, image upload, QR and printable reports are supplied in source.
- 105 TS/TSX files transpiled, 381 relative imports resolved, 3 Python unit tests and 4 FastAPI checks passed in the packaging environment. Node syntax check for the local test script passed. These do not prove a complete TypeScript build or working PostgreSQL integration. Npm registry could not be reached here; Windows installer and API demo script have not been executed on the target system. Browser control not available. Manual responsive, invoice printing and accessibility testing still needed.
- No production hosting, real payments, supplier order automation, WebSockets, email delivery or production security certification. Notifications/chat use polling. Forecast depends on sales history. Synthetic forecasts are demonstration only, not measured real-world accuracy.
- Role checks and tenant restrictions should be verified by the demo script and manual browser test before submission. Postman collection is provided under postman/.
