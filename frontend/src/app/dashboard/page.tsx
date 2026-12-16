import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Ticket, AlertCircle, Clock, CheckCircle, XCircle, Plus } from 'lucide-react';
import { getSession } from '@/lib/auth/session';
import { apiFetch, authHeaders } from '@/lib/api/client';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { StatsCard } from '@/components/dashboard/stats-card';
import { RecentTickets } from '@/components/dashboard/recent-tickets';
import type { Stats } from '@/types';

export const metadata: Metadata = { title: 'Dashboard' };

// SSR — always fetch fresh data
export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) redirect('/login');

  const { user } = session;

  // Customers don't have access to stats — redirect them to tickets
  if (user.role === 'customer') {
    redirect('/tickets');
  }

  const result = await apiFetch<Stats>('/api/v1/stats', {
    headers: authHeaders(session.accessToken, session.tenantSlug),
    cache: 'no-store',
  });

  const stats = result.ok ? result.data : null;

  return (
    <DashboardShell user={user} pageTitle="Dashboard">
      {/* Welcome */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Welcome back, {user.name.split(' ')[0]}!
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Here&apos;s what&apos;s happening in your workspace.
          </p>
        </div>
        <Link
          href="/tickets?new=1"
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">New Ticket</span>
        </Link>
      </div>

      {/* API error */}
      {!stats && (
        <div className="mb-6 flex items-center gap-3 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4 text-sm text-amber-800 dark:text-amber-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          Could not load statistics. Please refresh.
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        <StatsCard
          title="Total Tickets"
          value={stats?.tickets.total ?? 0}
          icon={Ticket}
          color="blue"
        />
        <StatsCard
          title="Open"
          value={stats?.tickets.byStatus.open ?? 0}
          icon={AlertCircle}
          color="amber"
        />
        <StatsCard
          title="In Progress"
          value={stats?.tickets.byStatus.in_progress ?? 0}
          icon={Clock}
          color="blue"
        />
        <StatsCard
          title="Resolved"
          value={stats?.tickets.byStatus.resolved ?? 0}
          icon={CheckCircle}
          color="emerald"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-4 mb-8">
        <div className="lg:col-span-1">
          <StatsCard
            title="Closed"
            value={stats?.tickets.byStatus.closed ?? 0}
            icon={XCircle}
            color="slate"
          />
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-5 lg:col-span-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-3">
            Priority Breakdown
          </p>
          <div className="flex flex-wrap gap-4">
            {(['low', 'medium', 'high', 'urgent'] as const).map((p) => {
              const count = stats?.tickets.byPriority[p] ?? 0;
              const colors = {
                low: 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300',
                medium: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300',
                high: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300',
                urgent: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300',
              };
              return (
                <div key={p} className={`rounded-lg px-3 py-2 ${colors[p]}`}>
                  <p className="text-xs font-medium capitalize">{p}</p>
                  <p className="text-xl font-bold">{count}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent tickets */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">Recent Tickets</h3>
          <Link href="/tickets" className="text-sm text-blue-600 dark:text-blue-400 hover:underline">
            View all
          </Link>
        </div>
        <RecentTickets tickets={stats?.recentTickets ?? []} />
      </div>
    </DashboardShell>
  );
}
