/**
 * Typed live API helper for apps/student-web.
 * Connects to Neon PostgreSQL via apps/api.
 */

const DEFAULT_API_BASE = "https://coaching-project-9gri.onrender.com";
const REQUEST_TIMEOUT_MS = 45_000;
const USER_KEY = "devsamp_web_user_id";
const COURSE_KEY = "devsamp_web_course_id";
const PENDING_COURSE_KEY = "devsamp_web_pending_course_id";

export function getWebApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (configured && configured.length > 0) {
    return configured.replace(/\/+$/, "");
  }
  return DEFAULT_API_BASE;
}

const TEN_YEARS_SECONDS = 315_360_000;

function readCookie(key: string): string | null {
  if (typeof document === "undefined") return null;
  try {
    const prefix = `${encodeURIComponent(key)}=`;
    const match = document.cookie
      .split("; ")
      .find((part) => part.startsWith(prefix));
    return match ? decodeURIComponent(match.slice(prefix.length)) : null;
  } catch {
    return null;
  }
}

function writeCookie(key: string, value: string | null) {
  if (typeof document === "undefined") return;
  try {
    if (value) {
      document.cookie = `${encodeURIComponent(key)}=${encodeURIComponent(value)}; max-age=${TEN_YEARS_SECONDS}; path=/; SameSite=Lax`;
    } else {
      document.cookie = `${encodeURIComponent(key)}=; max-age=0; path=/; SameSite=Lax`;
    }
  } catch {
    // ignore cookie errors
  }
}

function readKey(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    const fromStorage = window.localStorage.getItem(key);
    if (fromStorage) return fromStorage;
    const fromCookie = readCookie(key);
    if (fromCookie) {
      window.localStorage.setItem(key, fromCookie);
      return fromCookie;
    }
    return null;
  } catch {
    return readCookie(key);
  }
}

function writeKey(key: string, value: string | null) {
  if (typeof window === "undefined") return;
  try {
    if (value) window.localStorage.setItem(key, value);
    else window.localStorage.removeItem(key);
  } catch {
    // ignore storage errors
  }
  writeCookie(key, value);
}

export const webSession = {
  getUserId: () => readKey(USER_KEY),
  setUserId: (id: string) => writeKey(USER_KEY, id),
  getCourseId: () => readKey(COURSE_KEY),
  setCourseId: (id: string | null) => writeKey(COURSE_KEY, id),
  setPendingCourseId: (id: string | null) => writeKey(PENDING_COURSE_KEY, id),
  consumePendingCourseId: () => {
    const v = readKey(PENDING_COURSE_KEY);
    writeKey(PENDING_COURSE_KEY, null);
    return v;
  },
  clear: () => {
    writeKey(USER_KEY, null);
    writeKey(COURSE_KEY, null);
    writeKey(PENDING_COURSE_KEY, null);
  },
};

export async function webApi<T>(path: string, init?: RequestInit): Promise<T> {
  const userId = webSession.getUserId();
  const courseId = webSession.getCourseId();
  const method = (init?.method ?? "GET").toUpperCase();
  const maxAttempts = method === "GET" ? 2 : 1;

  let res: Response | null = null;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      res = await fetch(`${getWebApiBaseUrl()}${path}`, {
        ...init,
        signal: init?.signal ?? controller.signal,
        headers: {
          "Content-Type": "application/json",
          "x-tenant-code": "NORTH1",
          ...(userId ? { "x-user-id": userId } : {}),
          ...(courseId ? { "x-course-id": courseId } : {}),
          ...init?.headers,
        },
      });
      clearTimeout(timer);
      if (res.status >= 502 && res.status <= 504 && attempt < maxAttempts - 1) {
        await new Promise((r) => setTimeout(r, 1500));
        continue;
      }
      break;
    } catch {
      clearTimeout(timer);
      if (attempt < maxAttempts - 1) {
        await new Promise((r) => setTimeout(r, 1500));
        continue;
      }
      throw new Error("Unable to reach DevSamp API server. Please check your internet connection.");
    }
  }

  if (!res) {
    throw new Error("Unable to reach DevSamp API server. Please try again.");
  }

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
