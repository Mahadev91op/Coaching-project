# Contributing to DevSamp Coaching Platform

Thank you for contributing to the DevSamp Coaching Platform monorepo.

## Getting Started

1. Ensure Node.js `>= 20.0.0` and `pnpm >= 9.0.0` are installed.
2. Copy `.env.example` to `.env` (or app-specific `.env.local`) and configure local development placeholders.
3. Run `pnpm install`.
4. Verify the baseline with `pnpm typecheck`, `pnpm lint`, `pnpm test`, and `pnpm build`.

## Branching & Commits

- Create feature branches from `main` using `feat/<topic>`, `fix/<topic>`, `docs/<topic>`, or `chore/<topic>`.
- Use Conventional Commits (see `.agent/rules/19-git-commit-rules.md`).
- Keep pull requests focused, small, and easy to review.

## Pull Request Checklist

- [ ] Respects monorepo package boundaries and avoids circular dependencies.
- [ ] Enforces server-side `tenantId` isolation and authorization on every protected change.
- [ ] Validates external input with Zod schemas.
- [ ] Passes `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build`.
- [ ] Updates relevant documentation under `docs/`.
- [ ] Contains no secrets, credentials, or unintended edits to `Files/`.
