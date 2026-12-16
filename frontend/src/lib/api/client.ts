/**
 * Server-side API client for Next.js Route Handlers and Server Components.
 * Never imported in browser code — BACKEND_URL is not prefixed with NEXT_PUBLIC_.
 */

const BACKEND_URL = process.env.BACKEND_URL ?? 'http://localhost:3000';

export type ApiResult<T> =
  | { ok: true; data: T; status: number }
  | { ok: false; message: string; status: number };

interface FetchOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  cache?: RequestCache;
  next?: NextFetchRequestConfig;
}

export async function apiFetch<T>(
  path: string,
  options: FetchOptions = {}
): Promise<ApiResult<T>> {
  const { method = 'GET', body, headers = {}, cache, next } = options;

  const init: RequestInit = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    ...(cache ? { cache } : {}),
    ...(next ? { next } : {}),
  };

  if (body !== undefined) {
    init.body = JSON.stringify(body);
  }

  try {
    const res = await fetch(`${BACKEND_URL}${path}`, init);
    const json = await res.json();

    if (!res.ok) {
      return { ok: false, message: json.message ?? 'An error occurred', status: res.status };
    }

    return { ok: true, data: json.data as T, status: res.status };
  } catch {
    return { ok: false, message: 'Network error — please try again', status: 0 };
  }
}

/** Build standard auth headers for a request */
export function authHeaders(accessToken: string, tenantSlug: string): Record<string, string> {
  return {
    Authorization: `Bearer ${accessToken}`,
    'X-Tenant-Slug': tenantSlug,
  };
}
