import Link from 'next/link';
import { formatRelative } from '@/lib/utils/format';
import { TicketStatusBadge } from '@/components/tickets/ticket-status-badge';
import { TicketPriorityBadge } from '@/components/tickets/ticket-priority-badge';
import type { Stats } from '@/types';

type RecentTicket = Stats['recentTickets'][number];

export function RecentTickets({ tickets }: { tickets: RecentTicket[] }) {
  if (tickets.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-8 text-center">
        <p className="text-sm text-slate-500 dark:text-slate-400">No tickets yet.</p>
        <Link href="/tickets" className="mt-2 inline-block text-sm text-blue-600 dark:text-blue-400 hover:underline">
          Create the first one
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700/50">
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                Title
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                Status
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                Priority
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide hidden sm:table-cell">
                Created
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
            {tickets.map((t) => (
              <tr key={t._id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                <td className="px-4 py-3">
                  <Link
                    href={`/tickets/${t._id}`}
                    className="font-medium text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 transition-colors line-clamp-1"
                  >
                    {t.title}
                  </Link>
                  <p className="text-xs text-slate-400 mt-0.5">{t.createdBy.name}</p>
                </td>
                <td className="px-4 py-3">
                  <TicketStatusBadge status={t.status} />
                </td>
                <td className="px-4 py-3">
                  <TicketPriorityBadge priority={t.priority} />
                </td>
                <td className="px-4 py-3 text-slate-500 dark:text-slate-400 hidden sm:table-cell">
                  {formatRelative(t.createdAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
