'use client';

import { useState } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { Plus, AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTickets } from '@/hooks/use-tickets';
import { useSocketTicketsList } from '@/lib/socket/use-socket-tickets-list';
import { TicketTable } from '@/components/tickets/ticket-table';
import { TicketFilters } from '@/components/tickets/ticket-filters';
import { Dialog } from '@/components/ui/dialog';
import { TicketForm } from '@/components/tickets/ticket-form';
import { Button } from '@/components/ui/button';
import type { User } from '@/types';

interface TicketsClientProps {
  user: User;
  accessToken: string;
}

export function TicketsClient({ user, accessToken }: TicketsClientProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const page = parseInt(searchParams.get('page') ?? '1', 10);
  const status = searchParams.get('status') ?? '';
  const priority = searchParams.get('priority') ?? '';
  const search = searchParams.get('search') ?? '';

  const [dialogOpen, setDialogOpen] = useState(searchParams.get('new') === '1');

  // Real-time: invalidate list when tickets change
  useSocketTicketsList(accessToken);

  const { data, isLoading, isError, error } = useTickets({
    page,
    limit: 20,
    status: status || undefined,
    priority: priority || undefined,
    search: search || undefined,
  });

  const pagination = data?.pagination;

  const goPage = (p: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', String(p));
    router.push(`${pathname}?${params.toString()}`);
  };

  return (
    <>
      {/* Header */}
      <div className="mb-6 flex items-center justify-between gap-4">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {pagination ? `${pagination.total} ticket${pagination.total !== 1 ? 's' : ''}` : ''}
        </p>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="h-4 w-4" />
          New Ticket
        </Button>
      </div>

      {/* Filters */}
      <div className="mb-4">
        <TicketFilters />
      </div>

      {/* Error */}
      {isError && (
        <div className="mb-4 flex items-center gap-3 rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-4 text-sm text-red-700 dark:text-red-400">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {(error as Error)?.message ?? 'Failed to load tickets.'}
        </div>
      )}

      {/* Table */}
      <TicketTable tickets={data?.tickets ?? []} isLoading={isLoading} userRole={user.role} />

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm text-slate-600 dark:text-slate-400">
          <span>
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page <= 1}
              onClick={() => goPage(pagination.page - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
              Prev
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => goPage(pagination.page + 1)}
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* New Ticket Dialog */}
      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="New Ticket"
        description="Describe the issue and we'll get it resolved."
      >
        <TicketForm
          onSuccess={() => setDialogOpen(false)}
          onCancel={() => setDialogOpen(false)}
        />
      </Dialog>
    </>
  );
}
