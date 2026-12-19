# 15 — Accessibility Rules

1. Target **WCAG 2.1 AA** compliance across `apps/student-web` and `apps/admin-web`.
2. Ensure sufficient color contrast for text, muted labels, buttons, badges, and focus indicators.
3. Use semantic HTML elements (`main`, `nav`, `header`, `button`, `label`, `table`) instead of clickable `div`s.
4. Support full keyboard navigation and visible focus rings on all interactive web controls.
5. Associate every form input with an explicit `<label>` and announce validation errors via `aria-invalid` / `aria-describedby`.
6. Provide `accessibilityLabel` and `accessibilityRole` on interactive mobile icon buttons and custom controls.
7. Never communicate status solely by color (pair colors with text or icons).
