# 23 — Logging & Monitoring Rules

1. Emit structured JSON logs in production (compatible with standard log aggregators).
2. Attach a correlation `requestId` (and `tenantId` / `userId` where safely available) to every API request log.
3. Redact sensitive headers (`Authorization`, `Cookie`), secrets, passwords, tokens, and PII fields before logging.
4. Log levels: `debug` (dev diagnostics), `info` (key lifecycle/domain events), `warn` (recoverable anomalies), `error` (unexpected failures requiring attention).
5. Emit separate, immutable **audit logs** for security-sensitive actions (auth, role changes, fee overrides, tenant administration).
6. Never use `console.log` in web or mobile production code (`no-console` ESLint rule warns).
