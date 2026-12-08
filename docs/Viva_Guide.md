# CommerceIQ — Viva preparation

**1. What problem does CommerceIQ solve?**

Centralizes store, inventory, sales, procurement and B2B supplier operations across separate business tenants.

**2. Why React?**

Reusable components, hooks and declarative UI; Redux Toolkit shares application state and React Router controls navigation.

**3. Why NestJS?**

Modules, controllers, dependency injection and services separate HTTP transport from business logic.

**4. What is a DTO?**

A request contract validated by class-validator and the global ValidationPipe; unexpected properties are rejected in supplied bootstrap code.

**5. Middleware versus guard?**

Middleware runs around incoming requests, such as logging; guards decide whether the caller can access a route.

**6. Authentication versus authorization?**

Authentication establishes identity; authorization checks role and tenant/store membership.

**7. How is password security handled?**

bcrypt hashing; passwords are not stored in plaintext. JWT is signed and protected API requests use bearer authentication.

**8. How does tenant isolation work?**

API checks organization/store membership and role, not only visible menus. Automated QA denied access in both directions for two tenants.

**9. Why PostgreSQL and TypeORM?**

Relational integrity, transactions and SQL querying; TypeORM maps entities and manages schema migrations.

**10. Why transactions for orders?**

Order and inventory changes must succeed or fail together; cancellation restores the recorded quantities.

**11. What is normalization?**

Separate stores, products, customers and line items avoid duplicating data; keys link related records.

**12. What advanced features are implemented?**

Image upload, email notifications, search/filter/pagination, real-time messaging, analytics, QR labels, reports and audit logs.

**13. How does WebSocket differ from REST?**

A persistent connection pushes messages, while REST is request-response. Simultaneous authenticated chat was tested.

**14. What happens after quote acceptance?**

Accepted quotation can be converted to a draft purchase order mapped to an internal product; receipt updates inventory. Supplier stock is not automatically reserved.

**15. What is the AI feature?**

Demand prediction using Random Forest regression; delivered sales history is the input and reorder guidance is the output.

**16. Why a chronological split?**

Training on earlier observations and evaluating later observations reduces future-to-past leakage.

**17. What are MAE and RMSE?**

MAE is mean absolute error; RMSE is root mean squared error and weights larger errors more. Lower is better.

**18. What were the measured errors?**

Synthetic QA: RF MAE 2.5478, RMSE 3.5918; baseline 3.9286 and 5.3496. Not real-world accuracy.

**19. What did the final QA find?**

37 full passes out of 42; five broad browser cases remain partially verified. The specific mobile focus defect was fixed and retested.

**20. What is an audit log?**

A record linking significant actions to actors, store scope and time for accountability.

**21. Why no production claim?**

Local test scope, synthetic data, incomplete browser checks and unverified fresh install. Production hosting and payment processing are outside scope.

**22. How do you prevent secrets in Git?**

Ignore private environment files, scan staged content and maintain only placeholders; rotate any leaked credentials.
