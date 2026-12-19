# Shared Package Guidelines

## Allowed Dependency Graph (Strictly Acyclic DAG)

```text
typescript-config (tooling)
eslint-config     (tooling)

config            -> (none)
types             -> (none)
validation        -> zod
shared            -> types
api-client        -> types, shared
database          -> config, types, drizzle-orm   [SERVER-ONLY]
auth              -> config, types                [AUTH CONTRACT]
ui-web            -> types, shared, react         [WEB-ONLY]
ui-mobile         -> types, shared, react         [MOBILE-ONLY]

apps/api          -> config, types, validation, shared, database, auth
apps/student-web  -> config, types, validation, shared, api-client, ui-web
apps/admin-web    -> config, types, validation, shared, api-client, ui-web
apps/mobile       -> config, types, validation, shared, api-client, ui-mobile
```

## Rules

1. Never merge `ui-web` and `ui-mobile` — browser DOM and React Native runtimes differ fundamentally.
2. Keep `shared` free of browser, Node, and React Native globals.
3. Build shared packages to `dist/` with `tsc` so all consumers import compiled ESM + `.d.ts` cleanly.
4. Never introduce circular dependencies between packages.
