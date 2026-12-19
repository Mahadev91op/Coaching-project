/**
 * Official DevSamp Brand + Premium Study SaaS Design Tokens.
 * Cool Mist Canvas (#EEF2F7) makes Pure White (#FFFFFF) cards pop with depth.
 */

export const colors = {
  primary: "#155EEF",
  primaryDark: "#004EEB",
  onPrimary: "#FFFFFF",
  primarySoft: "#EBF2FF",
  primaryContainer: "#EBF2FF",
  primaryBorder: "#B2CCFF",
  onPrimaryContainer: "#101828",

  navy: "#0B162C",
  navyMid: "#132A56",
  canvas: "#EEF2F7",
  surface: "#FFFFFF",
  surfaceSubtle: "#F4F6FA",

  text: "#0F172A",
  textSecondary: "#334155",
  muted: "#64748B",

  border: "#DCE3EC",
  borderStrong: "#CBD5E1",

  success: "#079455",
  successSoft: "#ECFDF3",
  successContainer: "#ECFDF3",
  onSuccessContainer: "#054F31",

  warning: "#DC6803",
  warningSoft: "#FFFAEB",
  warningContainer: "#FFFAEB",
  onWarningContainer: "#93370D",

  error: "#D92D20",
  errorSoft: "#FEF3F2",
  errorContainer: "#FEF3F2",
  onErrorContainer: "#912018",
} as const;

export const radius = {
  xs: 6,
  sm: 8,
  base: 10,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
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
  stateChange: 160,
  surfaceEnter: 240,
  surfaceExit: 150,
} as const;

export const cardShadow = {
  shadowColor: "#0F172A",
  shadowOpacity: 0.06,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 3,
} as const;
