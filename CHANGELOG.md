# Changelog

All notable changes to the DevSamp Coaching Platform monorepo will be documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-19

### Added

- Initial monorepo foundation with `pnpm` workspaces and Turborepo.
- Four application scaffolds: `apps/student-web`, `apps/admin-web`, `apps/mobile`, `apps/api`.
- Eleven shared packages: `typescript-config`, `eslint-config`, `config`, `types`, `validation`, `shared`, `api-client`, `database`, `auth`, `ui-web`, `ui-mobile`.
- AI coding agent governance: `AGENTS.md`, `GEMINI.md`, `.agent/rules/` (26 rule files), `.agent/workflows/` (12 workflow files).
- Comprehensive technical, multi-tenancy, database, security, API, integration, testing, and deployment documentation under `docs/`.
- Environment variable templates, ESLint/Prettier/TypeScript configs, GitHub Actions CI template, and Docker Compose PostgreSQL dev foundation.

### Note

- Foundation only. No product features, business logic, database tables, or authentication flows are implemented yet.
