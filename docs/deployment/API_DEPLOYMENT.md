# API Deployment

> **STATUS: PLANNED — Not deployed yet.**

- Build with `pnpm --filter @devsamp/api build`; run with `node apps/api/dist/index.js`.
- Inject all secrets via the platform secret manager (never bake `.env` into Docker images).
- Configure liveness/readiness probes against `GET /health`.
- Run reviewed Drizzle migrations via `DATABASE_DIRECT_URL` before routing traffic to breaking schema versions.
