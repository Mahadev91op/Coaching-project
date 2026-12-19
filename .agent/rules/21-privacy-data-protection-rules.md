# 21 — Privacy & Data Protection Rules

1. Collect only the personal data required for coaching institute operations (data minimization).
2. Protect student, parent, teacher, and staff PII (emails, phones, addresses, payment details, academic records).
3. Never log passwords, session tokens, OTPs, payment secrets, or full PII payloads in application logs.
4. Never store raw card numbers or bank secrets — delegate payment collection to Razorpay.
5. Enforce tenant-scoped retention and deletion workflows so one institute's export/deletion never touches another tenant's records.
6. Support parent/guardian consent considerations for minor students when onboarding features are designed.
