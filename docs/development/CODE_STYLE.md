# Code Style

- **Formatter:** Prettier (`.prettierrc.json`: 2 spaces, semicolons, double quotes, trailing commas, `printWidth: 100`, LF line endings).
- **Linter:** ESLint 9 flat config via `@devsamp/eslint-config`.
- **Naming:** `kebab-case` folders/files, `PascalCase` React components, `camelCase` functions/vars, `UPPER_SNAKE_CASE` constants.
- **Imports:** Prefer `import type` for types; avoid deep relative paths across packages (use `@devsamp/*`).
