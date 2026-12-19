/**
 * Platform-wide immutable constants shared across web, mobile, and API.
 * Do NOT store secrets or runtime environment values here.
 */

export const PLATFORM_NAME = "DevSamp Coaching Platform" as const;

export const API_VERSION = "v1" as const;

export const USER_ROLES = [
  "platform_admin",
  "institute_owner",
  "admin",
  "academic_coordinator",
  "teacher",
  "accountant",
  "receptionist",
  "counsellor",
  "branch_manager",
  "support_staff",
  "student",
  "parent",
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const PAGINATION_DEFAULTS = {
  page: 1,
  limit: 20,
  maxLimit: 100,
} as const;
