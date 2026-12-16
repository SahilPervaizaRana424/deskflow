/**
 * Server-side token refresh — called from Route Handlers when access token is expired.
 * Returns the new session or null if refresh fails.
 */

import { apiFetch } from '@/lib/api/client';
import { clearSession, setSession } from '@/lib/auth/session';
import type { Session } from '@/types';

interface RefreshResponse {
  accessToken: string;
  refreshToken: string;
}

export async function refreshSession(
  currentSession: Session
): Promise<Session | null> {
  const result = await apiFetch<RefreshResponse>('/api/v1/auth/refresh', {
    method: 'POST',
    body: { refreshToken: currentSession.refreshToken },
  });

  if (!result.ok) {
    await clearSession();
    return null;
  }

  const newSession: Session = {
    ...currentSession,
    accessToken: result.data.accessToken,
    refreshToken: result.data.refreshToken,
  };

  await setSession(newSession);
  return newSession;
}
