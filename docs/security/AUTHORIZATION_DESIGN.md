# Authorization Design

> **STATUS: PLANNED — RBAC guards and permission matrices are not implemented yet.**

## Planned Roles (`@devsamp/config`)

- **Platform:** `platform_admin`
- **Institute Leadership:** `institute_owner`, `admin`, `branch_manager`
- **Academics:** `academic_coordinator`, `teacher`
- **Operations & Finance:** `accountant`, `receptionist`, `counsellor`, `support_staff`
- **Learners & Families:** `student`, `parent`

## Enforcement Rules

1. Authorization checks run **server-side** in `apps/api` before executing service/repository logic.
2. Permissions check: **Actor authenticated** + **Active tenant membership** + **Role/permission granted** + **Resource/branch scope matches**.
3. Frontend route guards and sidebar filtering in `apps/admin-web` are UX conveniences only.
