import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * Typed live API helper for apps/mobile.
 * Persists `activeUserId`, `activeCourseId`, and `pendingPurchaseCourseId`
 * in AsyncStorage (Android/iOS) + localStorage (Web) for unlimited-lifetime sessions.
 */

const DEFAULT_API_BASE = "https://coaching-project-9gri.onrender.com";
const REQUEST_TIMEOUT_MS = 45_000;
const USER_STORAGE_KEY = "devsamp_active_user_id";
const COURSE_STORAGE_KEY = "devsamp_active_course_id";
const PENDING_COURSE_KEY = "devsamp_pending_course_id";

export function getApiBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (configured && configured.length > 0) {
    return configured.replace(/\/+$/, "");
  }
  return DEFAULT_API_BASE;
}

function readWebStorage(key: string): string | null {
  try {
    if (typeof globalThis !== "undefined" && "localStorage" in globalThis) {
      const storage = (globalThis as { localStorage?: { getItem: (k: string) => string | null } })
        .localStorage;
      return storage?.getItem(key) ?? null;
    }
  } catch {
    // ignore storage read errors
  }
  return null;
}

function writeStorage(key: string, value: string | null) {
  try {
    if (typeof globalThis !== "undefined" && "localStorage" in globalThis) {
      const storage = (
        globalThis as {
          localStorage?: {
            setItem: (k: string, v: string) => void;
            removeItem: (k: string) => void;
          };
        }
      ).localStorage;
      if (value) {
        storage?.setItem(key, value);
      } else {
        storage?.removeItem(key);
      }
    }
  } catch {
    // ignore web storage errors
  }

  // Always persist to AsyncStorage on native (Android/iOS) & web
  if (value) {
    void AsyncStorage.setItem(key, value).catch(() => undefined);
  } else {
    void AsyncStorage.removeItem(key).catch(() => undefined);
  }
}

let activeTenantCode = "NORTH1";
let activeUserId: string | null = readWebStorage(USER_STORAGE_KEY);
let activeCourseId: string | null = readWebStorage(COURSE_STORAGE_KEY);
let pendingPurchaseCourseId: string | null = readWebStorage(PENDING_COURSE_KEY);
let hydrationPromise: Promise<{ userId: string | null; courseId: string | null }> | null = null;

/**
 * Hydrates persisted session state from AsyncStorage on app launch.
 * Idempotent and safe to await from splash screen or API requests.
 */
export function hydrateSession(): Promise<{ userId: string | null; courseId: string | null }> {
  if (hydrationPromise) return hydrationPromise;
  hydrationPromise = (async () => {
    try {
      const [rawUser, rawCourse, rawPending] = await Promise.all([
        AsyncStorage.getItem(USER_STORAGE_KEY),
        AsyncStorage.getItem(COURSE_STORAGE_KEY),
        AsyncStorage.getItem(PENDING_COURSE_KEY),
      ]);
      const storedUser = rawUser ?? readWebStorage(USER_STORAGE_KEY);
      const storedCourse = rawCourse ?? readWebStorage(COURSE_STORAGE_KEY);
      const storedPending = rawPending ?? readWebStorage(PENDING_COURSE_KEY);

      if (!activeUserId && storedUser) activeUserId = storedUser;
      if (!activeCourseId && storedCourse) activeCourseId = storedCourse;
      if (!pendingPurchaseCourseId && storedPending) pendingPurchaseCourseId = storedPending;
    } catch {
      // fall back to in-memory / web storage values
    }
    return { userId: activeUserId, courseId: activeCourseId };
  })();
  return hydrationPromise;
}

export function setActiveTenantCode(code: string) {
  activeTenantCode = code.trim().toUpperCase();
}

export function setActiveUserId(userId: string) {
  activeUserId = userId;
  writeStorage(USER_STORAGE_KEY, userId);
}

export function getActiveUserId(): string | null {
  return activeUserId;
}

export function setActiveCourseId(courseId: string) {
  activeCourseId = courseId;
  writeStorage(COURSE_STORAGE_KEY, courseId);
}

export function getActiveCourseId(): string | null {
  return activeCourseId;
}

export function setPendingPurchaseCourseId(courseId: string | null) {
  pendingPurchaseCourseId = courseId;
  writeStorage(PENDING_COURSE_KEY, courseId);
}

export function consumePendingPurchaseCourseId(): string | null {
  const val = pendingPurchaseCourseId;
  pendingPurchaseCourseId = null;
  writeStorage(PENDING_COURSE_KEY, null);
  return val;
}

export function clearActiveUser() {
  activeUserId = null;
  activeCourseId = null;
  pendingPurchaseCourseId = null;
  writeStorage(USER_STORAGE_KEY, null);
  writeStorage(COURSE_STORAGE_KEY, null);
  writeStorage(PENDING_COURSE_KEY, null);
}

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  await hydrateSession();
  const url = `${getApiBaseUrl()}${path}`;
  const method = (init?.method ?? "GET").toUpperCase();
  const maxAttempts = method === "GET" ? 2 : 1;

  let res: Response | null = null;
  let lastError: unknown;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      res = await fetch(url, {
        ...init,
        signal: init?.signal ?? controller.signal,
        headers: {
          "Content-Type": "application/json",
          "x-tenant-code": activeTenantCode,
          ...(activeUserId ? { "x-user-id": activeUserId } : {}),
          ...(activeCourseId ? { "x-course-id": activeCourseId } : {}),
          ...init?.headers,
        },
      });
      clearTimeout(timer);
      if (res.status >= 502 && res.status <= 504 && attempt < maxAttempts - 1) {
        await new Promise<void>((r) => setTimeout(() => r(), 1500));
        continue;
      }
      break;
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
      if (attempt < maxAttempts - 1) {
        await new Promise<void>((r) => setTimeout(() => r(), 1500));
        continue;
      }
    }
  }

  if (!res) {
    throw new Error(
      lastError instanceof Error && lastError.name === "AbortError"
        ? "Server wakeup timed out. Please retry."
        : "Unable to connect to DevSamp server. Please check your internet connection.",
    );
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
