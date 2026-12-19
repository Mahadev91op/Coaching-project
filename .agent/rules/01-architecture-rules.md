# 01 — Architecture Rules

1. **Modular monolith first.** All backend domains live inside `apps/api/src/modules/`. Do not split services into microservices without an approved ADR.
2. **Clear application boundaries.**
   - `apps/student-web` contains only student-facing and public institute flows.
   - `apps/admin-web` contains institute owner, admin, coordinator, teacher, accountant, receptionist, counsellor, branch manager, and support staff flows.
   - `apps/mobile` shares no UI components with web apps.
   - `apps/api` is the single source of truth for business logic, authorization, and database access.
3. **Layered backend modules.** Each module separates routes/controllers (HTTP), services (business rules), repositories (Drizzle queries), schemas (Zod), and types.
4. **No business logic in UI or routes.** Keep React components and HTTP route handlers thin.
5. **No premature abstractions.** Introduce helper layers only when used in at least two real places or required for provider isolation (e.g., storage, payments).
6. **Document architectural changes.** Record significant decisions in `docs/architecture/ARCHITECTURE_DECISION_RECORDS.md`.
