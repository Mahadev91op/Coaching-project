# Web Deployment

> **STATUS: PLANNED — Not deployed yet.**

- Build with `pnpm --filter @devsamp/student-web build` and `pnpm --filter @devsamp/admin-web build`.
- Configure `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_STUDENT_WEB_URL`, and `NEXT_PUBLIC_ADMIN_WEB_URL` per environment.
- Never inject server-only secrets into `NEXT_PUBLIC_*` build arguments.
