/**
 * Browser-safe API client — routes all requests through the Next.js BFF proxy.
 * Tokens are never exposed to the browser; cookies are sent automatically.
 */

export type BrowserApiResult<T> =
  | { ok: true; data: T; status: number }
  | { ok: false; message: string; status: number };

interface FetchOptions {
  method?: string;
  body?: unknown;
}

export async function browserFetch<T>(
  path: string,
  options: FetchOptions = {}
): Promise<BrowserApiResult<T>> {
  const { method = 'GET', body } = options;

  // Routes through BFF proxy: /api/proxy/<backend-path>
  const url = `/api/proxy/${path.replace(/^\/api\/v1\//, '')}`;

  try {
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });

    const json = await res.json();

    if (!res.ok) {
      return { ok: false, message: json.message ?? 'An error occurred', status: res.status };
    }

    return { ok: true, data: json.data as T, status: res.status };
  } catch {
    return { ok: false, message: 'Network error — please try again', status: 0 };
  }
}

/** Call the Next.js BFF auth endpoints (not the proxy) */
export async function authFetch<T>(
  endpoint: string,
  body?: unknown
): Promise<BrowserApiResult<T>> {
  try {
    const res = await fetch(`/api/auth/${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });

    const json = await res.json();

    if (!res.ok) {
      return { ok: false, message: json.message ?? 'An error occurred', status: res.status };
    }

    return { ok: true, data: json as T, status: res.status };
  } catch {
    return { ok: false, message: 'Network error', status: 0 };
  }
}
