# Data Privacy

> **STATUS: PLANNED — Privacy and compliance processes to be finalized before production launch.**

- **Data Minimization:** Collect only fields required for admissions, learning, attendance, communication, and fee compliance.
- **Minors' Data:** Coaching institutes often serve students under 18. Onboarding flows should account for parent/guardian contact and consent requirements.
- **Log Redaction:** Never log passwords, session tokens, OTPs, Razorpay secrets, or unredacted PII.
- **Payment Data:** Never store raw card numbers/CVVs; Razorpay handles card/UPI collection.
- **Tenant Offboarding:** Support isolated per-tenant data export and deletion policies without affecting other institutes.
