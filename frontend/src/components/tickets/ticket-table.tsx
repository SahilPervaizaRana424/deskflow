'use client';

import Link from 'next/link';
import { formatRelative } from '@/lib/utils/format';
import { TicketStatusBadge } from './ticket-status-badge';
import { TicketPriorityBadge } from './ticket-priority-badge';
import { SkeletonRow } from '@/components/ui/skeleton';
import type { Ticket } from '@/types';

interface TicketTableProps {
  tickets: Ticket[];
  isLoading?: boolean;
  userRole: string;
}

export function TicketTable({ tickets, isLoading, userRole }: TicketTableProps) {
  if (isLoading) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 space-y-1">
        {Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)}
      </div>
    );
  }

  if (tickets.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-12 text-center">
        <p className="text-slate-500 dark:text-slate-400">No tickets match your filters.</p>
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
              {userRole !== 'customer' && (
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide hidden md:table-cell">
                  Customer
                </th>
              )}
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                Status
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide hidden sm:table-cell">
                Priority
              </th>
              {userRole !== 'customer' && (
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide hidden lg:table-cell">
                  Assigned To
                </th>
              )}
              <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide hidden xl:table-cell">
                Created
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
            {tickets.map((ticket) => (
              <tr
                key={ticket._id}
                className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors"
              >
                <td className="px-4 py-3">
                  <Link
                    href={`/tickets/${ticket._id}`}
                    className="font-medium text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 transition-colors line-clamp-1"
                  >
                    {ticket.title}
                  </Link>
                  <p className="text-xs text-slate-400 mt-0.5 font-mono">#{ticket._id.slice(-6)}</p>
                </td>
                {userRole !== 'customer' && (
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300 hidden md:table-cell">
                    {ticket.createdBy.name}
                  </td>
                )}
                <td className="px-4 py-3">
                  <TicketStatusBadge status={ticket.status} />
                </td>
                <td className="px-4 py-3 hidden sm:table-cell">
                  <TicketPriorityBadge priority={ticket.priority} />
                </td>
                {userRole !== 'customer' && (
                  <td className="px-4 py-3 text-slate-500 dark:text-slate-400 hidden lg:table-cell">
                    {ticket.assignedTo?.name ?? <span className="text-slate-300 dark:text-slate-600">Unassigned</span>}
                  </td>
                )}
                <td className="px-4 py-3 text-slate-500 dark:text-slate-400 hidden xl:table-cell">
                  {formatRelative(ticket.createdAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
