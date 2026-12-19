# Git Hooks (`.husky/`)

STATUS: PLANNED — Husky hook installation is not enabled yet until the repository is initialized with `git init`.

## Planned Hooks

- `pre-commit`: Run `prettier --check` and `eslint` on staged files (via `lint-staged`).
- `commit-msg`: Enforce Conventional Commits format (`feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `test:`).
- `pre-push`: Run `pnpm typecheck` on affected workspaces.
