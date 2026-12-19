# API Error Format

Every API error returns the standard envelope typed in `@devsamp/types`:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request payload",
    "details": [{ "field": "email", "message": "Invalid email address" }],
    "requestId": "req_01J..."
  }
}
```

## Standard Error Codes

- `VALIDATION_ERROR` (400 / 422)
- `UNAUTHORIZED` (401)
- `FORBIDDEN` (403)
- `TENANT_ACCESS_DENIED` (403)
- `NOT_FOUND` (404)
- `CONFLICT` (409)
- `RATE_LIMITED` (429)
- `INTERNAL_ERROR` (500 — never leak stack traces or SQL details)
