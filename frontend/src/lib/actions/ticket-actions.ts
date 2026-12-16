'use server';

import { getSession } from '@/lib/auth/session';
import { apiFetch, authHeaders } from '@/lib/api/client';
import { refreshSession } from '@/lib/auth/token-refresh';
import type { Ticket } from '@/types';

interface CreateTicketPayload {
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  tags?: string[];
}

export type CreateTicketResult =
  | { ok: true; ticket: Ticket }
  | { ok: false; message: string };

export async function createTicketAction(
  payload: CreateTicketPayload
): Promise<CreateTicketResult> {
  let session = await getSession();
  if (!session) return { ok: false, message: 'Not authenticated' };

  let result = await apiFetch<{ ticket: Ticket }>('/api/v1/tickets', {
    method: 'POST',
    body: payload,
    headers: authHeaders(session.accessToken, session.tenantSlug),
  });

  // If token expired, refresh and retry once
  if (!result.ok && result.status === 401) {
    const refreshed = await refreshSession(session);
    if (!refreshed) return { ok: false, message: 'Session expired — please log in again' };
    session = refreshed;
    result = await apiFetch<{ ticket: Ticket }>('/api/v1/tickets', {
      method: 'POST',
      body: payload,
      headers: authHeaders(session.accessToken, session.tenantSlug),
    });
  }

  if (!result.ok) return { ok: false, message: result.message };
  return { ok: true, ticket: result.data.ticket };
}
