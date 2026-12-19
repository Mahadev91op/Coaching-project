# 16 — Dependency Management Rules

1. Use `pnpm` exclusively. Keep `pnpm-lock.yaml` committed and install with `--frozen-lockfile` in CI.
2. Before adding a dependency, check whether an existing workspace package or platform API already covers the need.
3. Never install duplicate libraries for the same concern (e.g., two date libraries, two validation libraries, two HTTP clients).
4. Prefer actively maintained, stable releases — avoid canary, beta, or experimental versions unless documented and approved.
5. Add dependencies to the **specific** app/package that uses them, not the workspace root (root is for monorepo tooling only).
6. Audit licenses and security advisories when updating major dependencies.
