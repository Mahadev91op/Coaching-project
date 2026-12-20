# Application Boundaries

| Application        | Allowed Responsibilities                                                                                                 | Forbidden Responsibilities                                                        |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| `apps/student-web` | Public institute pages, student learning UX, student dashboards, calling `@devsamp/api`                                  | Admin/teacher management screens, direct DB access, server secrets in client code |
| `apps/admin-web`   | Institute owner, admin, coordinator, teacher, accountant, receptionist, counsellor, branch manager, and support staff UX | Direct DB access, trusting client-side role checks as security                    |
| `apps/mobile`      | Student iOS & Android UX via Expo + React Native Paper                                                                   | Web DOM APIs, `@devsamp/ui-web`, `@devsamp/database`, embedded secrets            |
| `apps/api`         | Authentication, tenant context, RBAC, validation, business rules, DB queries, integrations, webhooks                     | Rendering full frontend UIs                                                       |

## Shared Packages Boundary

- Cross-app code belongs in `packages/` — never import across `apps/*`.
- Server-only packages (`@devsamp/database`) must only be imported by server runtimes (`apps/api`).
