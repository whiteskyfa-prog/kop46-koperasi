/**
 * Relative-path API client for Kop46 Express + MySQL backend (/api/...).
 * Gracefully detects when running in pure client-only preview mode (no backend / non-JSON response)
 * so the app seamlessly falls back to safe localStorage state without crashing.
 */

let inMemoryToken: string | null = null;

export function setApiAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export function getApiAuthToken(): string | null {
  return inMemoryToken;
}

export interface ApiResult<T = Record<string, unknown>> {
  available: boolean;
  ok: boolean;
  status: number;
  data: T | null;
}

export async function apiRequest<T = Record<string, unknown>>(
  path: string,
  options: RequestInit = {}
): Promise<ApiResult<T>> {
  try {
    const headers = new Headers(options.headers || {});
    if (options.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    if (inMemoryToken && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${inMemoryToken}`);
    }

    const res = await fetch(path, {
      ...options,
      headers,
    });

    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (!contentType.includes('application/json')) {
      // Pure Vite SPA fallback (index.html) or non-JSON proxy error -> treat backend as unavailable
      return { available: false, ok: false, status: res.status, data: null };
    }

    const data = (await res.json()) as T & { message?: string };
    // 503 means MySQL is still starting up / unconfigured -> treat as DB unavailable for graceful fallback
    if (res.status === 503) {
      return { available: false, ok: false, status: 503, data };
    }

    return {
      available: true,
      ok: res.ok,
      status: res.status,
      data,
    };
  } catch {
    return {
      available: false,
      ok: false,
      status: 0,
      data: null,
    };
  }
}
