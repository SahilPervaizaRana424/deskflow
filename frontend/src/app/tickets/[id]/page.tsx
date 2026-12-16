import type { Metadata } from 'next';
import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { getSession } from '@/lib/auth/session';
import { apiFetch, authHeaders } from '@/lib/api/client';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { TicketDetailClient } from './ticket-detail-client';
import type { Ticket } from '@/types';

export const metadata: Metadata = { title: 'Ticket Details' };

export default async function TicketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  if (!session) redirect('/login');

  // Prefetch ticket for SSR — 404 if not found/not authorised
  const result = await apiFetch<{ ticket: Ticket }>(`/api/v1/tickets/${id}`, {
    headers: authHeaders(session.accessToken, session.tenantSlug),
    cache: 'no-store',
  });

  if (!result.ok) {
    if (result.status === 404) notFound();
    if (result.status === 403) redirect('/403');
    // For other errors we still render the client which will show an error state
  }

  const title = result.ok ? result.data.ticket.title : 'Ticket Details';

  return (
    <DashboardShell user={session.user} pageTitle="Ticket Details">
      <div className="mb-4">
        <Link
          href="/tickets"
          className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Tickets
        </Link>
        <h2 className="mt-2 text-xl font-bold text-slate-900 dark:text-white line-clamp-1">
          {title}
        </h2>
      </div>
      <TicketDetailClient
        ticketId={id}
        user={session.user}
        accessToken={session.accessToken}
      />
    </DashboardShell>
  );
}
