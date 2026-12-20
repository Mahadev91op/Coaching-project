# 20 — Code Review Rules

Review every change against:

1. **Tenant isolation:** Can any path read/write another institute's data?
2. **Authorization:** Are RBAC and ownership checks enforced server-side?
3. **Validation:** Are all external inputs validated with Zod?
4. **Boundaries:** Are package dependencies acyclic and server-only packages kept off clients?
5. **Simplicity:** Is there duplicated logic, dead code, or unnecessary abstraction?
6. **Tests:** Are critical paths and negative security cases covered?
7. **Docs & Env:** Are env examples and docs updated?
8. **Scope:** Does the diff stay strictly within the requested task?
