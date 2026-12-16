'use client';

import { useEffect } from 'react';
import { useTicket } from '@/hooks/use-tickets';
import { CommentsSection } from '@/components/tickets/comments-section';
import { StatusManager } from '@/components/tickets/status-manager';
import { TicketPriorityBadge } from '@/components/tickets/ticket-priority-badge';
import { TicketStatusBadge } from '@/components/tickets/ticket-status-badge';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate, formatRelative } from '@/lib/utils/format';
import { useSocketTicket } from '@/lib/socket/use-socket-ticket';
import { AssignAgent } from '@/components/tickets/assign-agent';
import type { User } from '@/types';

interface TicketDetailClientProps {
  ticketId: string;
  user: User;
  accessToken: string;
}

export function TicketDetailClient({ ticketId, user, accessToken }: TicketDetailClientProps) {
  const { data: ticket, isLoading, isError, error } = useTicket(ticketId);
  const isAgentOrAdmin = user.role === 'admin' || user.role === 'agent';

  // Real-time subscription
  useSocketTicket(ticketId, accessToken);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (isError || !ticket) {
    return (
      <div className="rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-6 text-sm text-red-700 dark:text-red-400">
        {(error as Error)?.message ?? 'Ticket not found.'}
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Main content */}
      <div className="lg:col-span-2 space-y-6">
        {/* Title + description */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-5">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <TicketStatusBadge status={ticket.status} />
            <TicketPriorityBadge priority={ticket.priority} />
            {ticket.tags.map((t) => (
              <span
                key={t}
                className="rounded-full bg-slate-100 dark:bg-slate-700 px-2 py-0.5 text-xs text-slate-600 dark:text-slate-300"
              >
                {t}
              </span>
            ))}
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-3">
            {ticket.title}
          </h2>
          <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
            {ticket.description}
          </p>
        </div>

        {/* Comments */}
        <CommentsSection ticketId={ticketId} user={user} />
      </div>

      {/* Sidebar */}
      <div className="space-y-4">
        {/* Status management (agent/admin only) */}
        {isAgentOrAdmin && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-3">
              Change Status
            </h4>
            <StatusManager ticketId={ticketId} currentStatus={ticket.status} />
          </div>
        )}

        {/* Details */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 space-y-3">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Details
          </h4>
          <dl className="space-y-2 text-sm">
            <div>
              <dt className="text-slate-500 dark:text-slate-400">ID</dt>
              <dd className="font-mono text-xs text-slate-600 dark:text-slate-300">{ticket._id}</dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Created by</dt>
              <dd className="text-slate-900 dark:text-slate-100">{ticket.createdBy.name}</dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400 mb-1">Assigned to</dt>
              <dd>
                {isAgentOrAdmin ? (
                  <AssignAgent
                    ticketId={ticketId}
                    assignedToId={ticket.assignedTo?._id}
                  />
                ) : (
                  <span className="text-slate-900 dark:text-slate-100">
                    {ticket.assignedTo?.name ?? <span className="text-slate-400">Unassigned</span>}
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 dark:text-slate-400">Created</dt>
              <dd title={formatDate(ticket.createdAt)} className="text-slate-600 dark:text-slate-300">
                {formatRelative(ticket.createdAt)}
              </dd>
            </div>
            {ticket.resolvedAt && (
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Resolved</dt>
                <dd className="text-slate-600 dark:text-slate-300">{formatDate(ticket.resolvedAt)}</dd>
              </div>
            )}
          </dl>
        </div>
      </div>
    </div>
  );
}
