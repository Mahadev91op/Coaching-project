# Design System

> **STATUS: PLANNED — Visual language specification. UI components and screens are not built yet.**

## Visual Direction

- **Aesthetic:** Clean, trustworthy, modern SaaS platform suitable for coaching institutes and students.
- **Theme:** Clean light theme foundation (dark mode can be evaluated later per tenant demand).
- **Avoid:** Unnecessary gradients, heavy drop shadows, neon accents, and excessive motion/animations.

## Color Foundation

| Token Role           | Guidance                                                                          |
| -------------------- | --------------------------------------------------------------------------------- |
| Primary              | Professional Blue (e.g., `#2563EB` base, `#1D4ED8` hover, `#EFF6FF` subtle tint)  |
| Surface / Background | Pure White (`#FFFFFF`) cards on soft neutral canvas (`#F8FAFC`)                   |
| Borders              | Subtle neutral gray (`#E2E8F0`)                                                   |
| Text Primary         | High-contrast slate (`#0F172A`)                                                   |
| Text Secondary       | Muted slate (`#475569`)                                                           |
| Semantic             | Success green, Warning amber, Error red, Info blue — always paired with text/icon |

Per-tenant branding (logo + primary brand accent override) will layer cleanly onto CSS variables (web) and React Native Paper theme tokens (mobile) while preserving contrast minimums.

## Typography & Spacing

- **Web:** Sans-serif system/Inter-style stack with clear heading scale (`h1`–`h4`), readable body (`14px`–`16px`), and `tabular-nums` for fees, scores, and dates.
- **Spacing:** 4px base unit (`4, 8, 12, 16, 24, 32, 48, 64`).
- **Radius:** Consistent rounded corners (6px–12px for cards/inputs).

## Required UI States

Every data-driven screen/view must define: **Loading**, **Empty**, **Error** (with retry), **Partial/Filtered**, and **Success**.

## Accessibility

- Target WCAG 2.1 AA contrast.
- Keyboard-navigable forms, dialogs, and tables on web.
- Min 44×44 pt touch targets on mobile.
