# Razorpay Integration

> **STATUS: PLANNED — Adapter placeholder exists at `apps/api/src/integrations/razorpay/`. No live credentials or payment processing exist yet.**

## Planned Design

- Isolate all Razorpay SDK/HTTP calls inside `apps/api/src/integrations/razorpay/`.
- Never expose `RAZORPAY_KEY_SECRET` or `RAZORPAY_WEBHOOK_SECRET` to web or mobile clients.
- Flow: server creates Razorpay order -> client completes checkout -> server verifies signature -> server records idempotent payment inside a DB transaction.
- Handle duplicate/out-of-order webhooks safely using verified HMAC signatures (raw body, timing-safe compare) and stored webhook event IDs.
- Keep payment records strictly scoped to `tenantId`.
