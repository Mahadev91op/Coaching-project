/**
 * Pure, runtime-agnostic helpers usable on web, mobile, and Node.js.
 * Do NOT import browser globals (`window`, `document`) or React Native APIs here.
 */

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
