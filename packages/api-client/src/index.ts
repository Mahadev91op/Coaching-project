import type { ApiResponse } from "@devsamp/types";

export interface ApiClientConfig {
  baseUrl: string;
  getHeaders?: () => Record<string, string> | Promise<Record<string, string>>;
}

/**
 * Minimal typed fetch client foundation.
 * Domain-specific endpoint methods will be added when API modules are implemented.
 */
export function createApiClient(config: ApiClientConfig) {
  const normalizedBaseUrl = config.baseUrl.replace(/\/+$/, "");

  async function request<T>(path: string, init?: RequestInit): Promise<ApiResponse<T>> {
    const extraHeaders = config.getHeaders ? await config.getHeaders() : {};
    const response = await fetch(`${normalizedBaseUrl}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...extraHeaders,
        ...init?.headers,
      },
    });
    return (await response.json()) as ApiResponse<T>;
  }

  return { request };
}
