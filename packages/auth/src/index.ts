import type { UserRole } from "@devsamp/config";
import type { TenantId } from "@devsamp/types";

/**
 * Shared authentication & authorization contract types.
 *
 * STATUS: PLANNED — Better Auth instance, session storage, and RBAC guards
 * will be implemented during the authentication phase.
 * See docs/security/AUTHENTICATION_DESIGN.md and docs/security/AUTHORIZATION_DESIGN.md.
 */

export interface AuthenticatedActor {
  readonly userId: string;
  readonly email: string;
  readonly tenantId: TenantId | null;
  readonly role: UserRole;
  readonly isPlatformAdmin: boolean;
}
