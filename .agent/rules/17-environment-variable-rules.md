# 17 — Environment Variable Rules

1. Maintain `.env.example`, `.env.development.example`, and `.env.production.example` with safe placeholder values only.
2. **Never commit** `.env`, `.env.local`, or any file containing real credentials.
3. **Public vs. server-only separation:**
   - Web client-exposed vars MUST use `NEXT_PUBLIC_*`.
   - Mobile client-exposed vars MUST use `EXPO_PUBLIC_*`.
   - Database URLs, `BETTER_AUTH_SECRET`, Razorpay secret/webhook secret, R2 secret keys, and email API keys MUST remain server-only.
4. When adding a new environment variable: add it to `.env.example`, document it in `docs/development/ENVIRONMENT_VARIABLES.md`, and parse it via Zod in the central API config layer (when implemented).
5. Fail fast on startup in production if required server-only env vars are missing or malformed.
