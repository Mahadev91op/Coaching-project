# Workflow: Web Feature Development

1. **Consult rules:** Read `04-nextjs-web-rules.md`, `10-ui-ux-design-rules.md`, and `15-accessibility-rules.md`.
2. **Choose app:** Student/public flows go in `apps/student-web`; institute admin/teacher/staff flows go in `apps/admin-web`.
3. **Reuse packages:** Use `@devsamp/ui-web`, `@devsamp/validation`, `@devsamp/api-client`, and `@devsamp/types`.
4. **Server vs Client:** Default to Server Components; keep `"use client"` scoped to interactive leaves.
5. **Data fetching:** Use TanStack Query on the client with explicit loading, empty, error, and success states.
6. **Verify:** Run `typecheck`, `lint`, `test`, and `build` for the affected web app.
