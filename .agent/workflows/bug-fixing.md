# Workflow: Bug Fixing

1. **Reproduce:** Capture exact steps, error message, affected app/package, and whether tenant isolation is impacted.
2. **Locate root cause:** Read logs and code paths carefully — do not patch symptoms blindly.
3. **Write regression test:** Add a failing test reproducing the bug when practical.
4. **Fix minimally:** Apply the smallest clean fix addressing the root cause.
5. **Verify:** Confirm the regression test passes and run `typecheck`, `lint`, `test`, and relevant `build`.
6. **Check security:** If the bug exposed cross-tenant or auth risks, also follow `security-review.md`.
