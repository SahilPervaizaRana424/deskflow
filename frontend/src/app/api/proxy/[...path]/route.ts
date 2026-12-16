/**
 * Generic BFF proxy — forwards authenticated requests to the backend.
 * The browser never sees BACKEND_URL or tokens; cookies remain HTTP-only.
 * URL: /api/proxy/<backend-path>  e.g. /api/proxy/tickets
 */

import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { refreshSession } from '@/lib/auth/token-refresh';

const BACKEND_URL = process.env.BACKEND_URL ?? 'http://localhost:3000';

async function handler(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const backendPath = '/api/v1/' + path.join('/');
  const search = req.nextUrl.search;

  let session = await getSession();

  if (!session) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  // Try the request; if 401 refresh once and retry
  let response = await forwardRequest(req, backendPath + search, session.accessToken, session.tenantSlug);

  if (response.status === 401) {
    const refreshed = await refreshSession(session);
    if (!refreshed) {
      return NextResponse.json({ message: 'Session expired' }, { status: 401 });
    }
    session = refreshed;
    response = await forwardRequest(req, backendPath + search, session.accessToken, session.tenantSlug);
  }

  const body = await response.text();
  return new NextResponse(body, {
    status: response.status,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function forwardRequest(
  req: NextRequest,
  path: string,
  accessToken: string,
  tenantSlug: string
): Promise<Response> {
  const method = req.method;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${accessToken}`,
    'X-Tenant-Slug': tenantSlug,
  };

  const init: RequestInit = { method, headers };

  if (!['GET', 'HEAD', 'DELETE'].includes(method)) {
    init.body = await req.text();
  }

  return fetch(`${BACKEND_URL}${path}`, init);
}

export { handler as GET, handler as POST, handler as PATCH, handler as PUT, handler as DELETE };
