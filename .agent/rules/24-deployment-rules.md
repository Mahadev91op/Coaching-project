# 24 — Deployment Rules

1. Keep builds deterministic using `pnpm install --frozen-lockfile` and Turborepo caching.
2. Never deploy directly from a dirty local workspace with uncommitted changes.
3. Run schema migrations deliberately with a documented rollback/forward-fix plan (never auto-drop columns in production).
4. Separate development, staging, and production databases, R2 buckets, auth secrets, and Razorpay keys.
5. Verify `/health` endpoints after every API deployment.
6. Document environment variable changes before releasing.
7. Do not run deployments or purchase cloud services unless explicitly authorized by the user.
