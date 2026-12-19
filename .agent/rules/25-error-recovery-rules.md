# 25 — Error Recovery Rules

1. When a command, build, or test fails, read the exact error output before changing code.
2. Fix the **root cause** — never silence errors with `any`, `@ts-ignore`, empty `catch` blocks, or disabled lint rules.
3. If a dependency or version conflict occurs, verify peer compatibility and record any adjustment in docs.
4. Keep fixes minimal and scoped to the failure; avoid unrelated refactors during debugging.
5. Re-run the failing check **and** any affected checks after applying a fix.
6. If blocked by missing credentials, external network limits, or ambiguous requirements, stop clearly and report what is needed instead of guessing or faking success.
