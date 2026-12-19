# Workflow: API Development

1. **Check contracts:** Review `11-api-contract-rules.md` and `12-validation-error-handling-rules.md`.
2. **Create/update module:** Place code under `apps/api/src/modules/<module>/` (`routes`, `service`, `repository`, `schema`, `types`, `test`).
3. **Validate input:** Parse params, query, and body with Zod (`@devsamp/validation`).
4. **Authorize:** Require authentication, load verified `tenantId` server-side, and check role/permission.
5. **Repository scoping:** Pass `tenantId` explicitly to every tenant-owned query.
6. **Standard response:** Return `{ success: true, data, meta? }` or `{ success: false, error }`.
7. **Test:** Add unit tests + negative cross-tenant isolation tests.
8. **Verify:** Run `lint`, `typecheck`, `test`, and `build` for `@devsamp/api`.
