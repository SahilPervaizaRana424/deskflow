import { NextRequest, NextResponse } from 'next/server';
import { apiFetch } from '@/lib/api/client';
import { setSession } from '@/lib/auth/session';
import type { User } from '@/types';

interface LoginResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export async function POST(req: NextRequest) {
  try {
    const { email, password, tenantSlug } = await req.json();

    if (!email || !password || !tenantSlug) {
      return NextResponse.json({ message: 'Missing required fields' }, { status: 400 });
    }

    const result = await apiFetch<LoginResponse>('/api/v1/auth/login', {
      method: 'POST',
      body: { email, password },
      headers: { 'X-Tenant-Slug': tenantSlug },
    });

    if (!result.ok) {
      return NextResponse.json({ message: result.message }, { status: result.status });
    }

    await setSession({
      user: result.data.user,
      accessToken: result.data.accessToken,
      refreshToken: result.data.refreshToken,
      tenantSlug,
    });

    return NextResponse.json({ user: result.data.user, role: result.data.user.role });
  } catch {
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
