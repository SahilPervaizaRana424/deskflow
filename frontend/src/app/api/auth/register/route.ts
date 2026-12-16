import { NextRequest, NextResponse } from 'next/server';
import { apiFetch } from '@/lib/api/client';
import type { Tenant, User } from '@/types';

interface RegisterResponse {
  tenant: Tenant;
  user: User;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const result = await apiFetch<RegisterResponse>('/api/v1/auth/register', {
      method: 'POST',
      body,
    });

    if (!result.ok) {
      return NextResponse.json({ message: result.message }, { status: result.status });
    }

    return NextResponse.json(result.data, { status: 201 });
  } catch {
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
