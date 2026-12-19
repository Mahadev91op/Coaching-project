# GEMINI.md — Antigravity / Gemini Agent Guidance

This file directs Gemini and Antigravity coding agents working inside the **DevSamp Coaching Platform** monorepo.

## Primary Instruction Source

Always read and obey [`AGENTS.md`](./AGENTS.md) first. It defines the architecture, security boundaries, coding standards, forbidden shortcuts, and definition of done.

## Detailed Rule Modules (`.agent/rules/`)

Load the rules matching your task before editing files:

- Core: `00-project-overview.md`, `01-architecture-rules.md`, `02-monorepo-rules.md`, `03-typescript-rules.md`
- Apps: `04-nextjs-web-rules.md`, `05-react-native-expo-rules.md`, `06-backend-api-rules.md`
- Data & Security: `07-database-drizzle-rules.md`, `08-multi-tenant-security-rules.md`, `09-authentication-authorization-rules.md`, `21-privacy-data-protection-rules.md`
- Contracts & Quality: `10-ui-ux-design-rules.md`, `11-api-contract-rules.md`, `12-validation-error-handling-rules.md`, `13-testing-quality-rules.md`, `14-performance-optimization-rules.md`, `15-accessibility-rules.md`
- Operations & Process: `16-dependency-management-rules.md`, `17-environment-variable-rules.md`, `18-documentation-rules.md`, `19-git-commit-rules.md`, `20-code-review-rules.md`, `22-integrations-rules.md`, `23-logging-monitoring-rules.md`, `24-deployment-rules.md`, `25-error-recovery-rules.md`

## Standard Workflows (`.agent/workflows/`)

Follow the corresponding step-by-step workflow for structured execution:
`new-feature-development.md`, `bug-fixing.md`, `database-change.md`, `api-development.md`, `mobile-feature-development.md`, `web-feature-development.md`, `security-review.md`, `code-review.md`, `testing-and-validation.md`, `release-preparation.md`, `dependency-update.md`, `documentation-update.md`.

## Repository Safety Notes

- Preserve `Files/` directory untouched — it contains existing reference PDFs provided by the user.
- Do not implement unrequested product features during foundation or documentation tasks.
- Always verify commands actually succeed before reporting results.
