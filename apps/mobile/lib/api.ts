/**
 * Typed live API helper for apps/mobile.
 * Reads live data from Neon PostgreSQL via apps/api.
 */

const DEFAULT_API_BASE = "http://localhost:4000";

export function getApiBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (configured && configured.length > 0) {
    return configured.replace(/\/+$/, "");
  }
  return DEFAULT_API_BASE;
}

let activeTenantCode = "NORTH1";

export function setActiveTenantCode(code: string) {
  activeTenantCode = code.trim().toUpperCase();
}

export function getActiveTenantCode(): string {
  return activeTenantCode;
}

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${getApiBaseUrl()}${path}`;
  const res = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "x-tenant-code": activeTenantCode,
      ...init?.headers,
    },
  });

  const json = (await res.json()) as {
    success: boolean;
    data?: T;
    error?: { message?: string };
  };

  if (!res.ok || !json.success || json.data === undefined) {
    throw new Error(json.error?.message ?? `Request failed (${res.status})`);
  }

  return json.data;
}
