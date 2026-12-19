# API Versioning

> **STATUS: PLANNED — Initial version is `v1`.**

- All business routes are prefixed `/api/v1/`.
- Additive, backward-compatible changes (new optional fields, new endpoints) stay within `v1`.
- Breaking changes (removing fields, changing field semantics or response envelopes) require a new major path version (`/api/v2/`) and a documented deprecation window for mobile clients that may lag behind web deployments.
