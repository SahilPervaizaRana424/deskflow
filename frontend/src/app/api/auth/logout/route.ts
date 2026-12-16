import { NextResponse } from 'next/server';
import { apiFetch } from '@/lib/api/client';
import { clearSession, getRefreshToken } from '@/lib/auth/session';

export async function POST() {
  try {
    const refreshToken = await getRefreshToken();

    if (refreshToken) {
      // Best-effort: tell backend to revoke the refresh token
      await apiFetch('/api/v1/auth/logout', {
        method: 'POST',
        body: { refreshToken },
      });
    }

    await clearSession();
    return NextResponse.json({ message: 'Logged out successfully' });
  } catch {
    // Always clear local session even if backend call fails
    await clearSession();
    return NextResponse.json({ message: 'Logged out' });
  }
}
