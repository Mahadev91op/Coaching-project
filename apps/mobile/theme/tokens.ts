/**
 * Exact design tokens extracted from Stitch DevSamp UI designs.
 */

export const colors = {
  primary: "#2563EB",
  onPrimary: "#FFFFFF",
  primaryContainer: "#EEF0FF",
  onPrimaryContainer: "#00174B",

  canvas: "#F8FAFC",
  surface: "#FFFFFF",
  surfaceSubtle: "#F1F5F9",

  text: "#0F172A",
  muted: "#64748B",

  border: "#E2E8F0",
  borderStrong: "#CBD5E1",

  success: "#16A34A",
  successContainer: "#ECFDF5",
  onSuccessContainer: "#003914",

  warning: "#D97706",
  warningContainer: "#FFFBEB",
  onWarningContainer: "#4D2600",

  error: "#DC2626",
  errorContainer: "#FEF2F2",
  onErrorContainer: "#690005",
} as const;

export const radius = {
  sm: 8,
  base: 10,
  md: 12,
  lg: 16,
  full: 9999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const motion = {
  stateChange: 150,
  surfaceEnter: 220,
  surfaceExit: 150,
} as const;
