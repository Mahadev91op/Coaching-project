/**
 * Common cross-platform TypeScript contracts.
 * Foundation only — domain entities will be added as modules are implemented.
 */

export type EntityId = string;
export type TenantId = string;

export interface TenantContext {
  readonly tenantId: TenantId;
  readonly instituteSlug: string;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta?: PaginationMeta;
}

export interface ApiErrorDetail {
  field?: string;
  message: string;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: ApiErrorDetail[];
    requestId?: string;
  };
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface HealthCheckStatus {
  status: "ok";
  service: string;
  timestamp: string;
}
