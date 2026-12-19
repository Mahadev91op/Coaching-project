# Workflow: Testing & Validation

1. Run `pnpm format:check`.
2. Run `pnpm lint`.
3. Run `pnpm typecheck`.
4. Run `pnpm test`.
5. Run `pnpm build`.
6. When web E2E specs exist, run `pnpm test:e2e`.
7. Report exact pass/fail output for every command executed; never claim unrun checks passed.
