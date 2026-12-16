import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { getSession } from '@/lib/auth/session';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { SkeletonRow } from '@/components/ui/skeleton';
import { TicketsClient } from './tickets-client';

export const metadata: Metadata = { title: 'Tickets' };

function TicketsSkeleton() {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 space-y-1">
      {Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} />)}
    </div>
  );
}

export default async function TicketsPage() {
  const session = await getSession();
  if (!session) redirect('/login');

  return (
    <DashboardShell user={session.user} pageTitle="Tickets">
      <Suspense fallback={<TicketsSkeleton />}>
        <TicketsClient user={session.user} accessToken={session.accessToken} />
      </Suspense>
    </DashboardShell>
  );
}
