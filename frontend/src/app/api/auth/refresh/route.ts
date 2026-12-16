import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { refreshSession } from '@/lib/auth/token-refresh';

export async function POST() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ message: 'No session' }, { status: 401 });
    }

    const newSession = await refreshSession(session);
    if (!newSession) {
      return NextResponse.json({ message: 'Session expired — please log in again' }, { status: 401 });
    }

    return NextResponse.json({ user: newSession.user });
  } catch {
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
