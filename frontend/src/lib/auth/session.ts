/**
 * Server-side session utilities — cookies are HTTP-only and never readable by JS.
 * This file must only be imported in Server Components, Route Handlers, Middleware,
 * and Server Actions.
 */

import { cookies } from 'next/headers';
import type { Session } from '@/types';

const ACCESS_TOKEN_KEY = 'df_access';
const REFRESH_TOKEN_KEY = 'df_refresh';
const TENANT_SLUG_KEY = 'df_tenant';
const USER_KEY = 'df_user';

const COOKIE_OPTS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
};

export async function setSession(session: Session): Promise<void> {
  const jar = await cookies();
  jar.set(ACCESS_TOKEN_KEY, session.accessToken, {
    ...COOKIE_OPTS,
    maxAge: 15 * 60, // 15 minutes (matches backend JWT_ACCESS_EXPIRES_IN)
  });
  jar.set(REFRESH_TOKEN_KEY, session.refreshToken, {
    ...COOKIE_OPTS,
    maxAge: 7 * 24 * 60 * 60, // 7 days
  });
  jar.set(TENANT_SLUG_KEY, session.tenantSlug, {
    ...COOKIE_OPTS,
    maxAge: 7 * 24 * 60 * 60,
  });
  // Store minimal user info (non-sensitive) for Server Components
  jar.set(USER_KEY, JSON.stringify(session.user), {
    ...COOKIE_OPTS,
    maxAge: 7 * 24 * 60 * 60,
  });
}

export async function clearSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(ACCESS_TOKEN_KEY);
  jar.delete(REFRESH_TOKEN_KEY);
  jar.delete(TENANT_SLUG_KEY);
  jar.delete(USER_KEY);
}

export async function getSession(): Promise<Session | null> {
  const jar = await cookies();
  const accessToken = jar.get(ACCESS_TOKEN_KEY)?.value;
  const refreshToken = jar.get(REFRESH_TOKEN_KEY)?.value;
  const tenantSlug = jar.get(TENANT_SLUG_KEY)?.value;
  const userRaw = jar.get(USER_KEY)?.value;

  if (!accessToken || !refreshToken || !tenantSlug || !userRaw) return null;

  try {
    const user = JSON.parse(userRaw);
    return { accessToken, refreshToken, tenantSlug, user };
  } catch {
    return null;
  }
}

export async function getAccessToken(): Promise<string | null> {
  const jar = await cookies();
  return jar.get(ACCESS_TOKEN_KEY)?.value ?? null;
}

export async function getRefreshToken(): Promise<string | null> {
  const jar = await cookies();
  return jar.get(REFRESH_TOKEN_KEY)?.value ?? null;
}

export async function getTenantSlug(): Promise<string | null> {
  const jar = await cookies();
  return jar.get(TENANT_SLUG_KEY)?.value ?? null;
}
