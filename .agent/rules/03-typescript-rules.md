# 03 — TypeScript Rules

1. Enable `strict: true` and `noUncheckedIndexedAccess: true` via `@devsamp/typescript-config`.
2. **Forbid `any`.** Use `unknown` with type narrowing or Zod parsing for untrusted data.
3. Prefer explicit return types on exported functions, service methods, and public package APIs.
4. Use `import type` for type-only imports to keep runtime bundles clean.
5. Handle `undefined` and `null` explicitly; never abuse non-null assertions (`!`) unless proven invariant.
6. Keep domain IDs and tenant IDs strongly typed (`EntityId`, `TenantId`) from `@devsamp/types`.
7. Avoid `@ts-ignore`. Use `@ts-expect-error` only with a brief reason and follow-up ticket when a third-party type bug requires it.
8. Keep enums simple: prefer `as const` arrays + derived union types (see `USER_ROLES` in `@devsamp/config`).
