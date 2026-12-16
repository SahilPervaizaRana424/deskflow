'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { browserFetch } from '@/lib/api/browser-client';
import { queryKeys } from '@/lib/query-keys';
import type { Ticket, Pagination } from '@/types';

export interface TicketFilters {
  page?: number;
  limit?: number;
  status?: string;
  priority?: string;
  search?: string;
}

interface TicketListResponse {
  tickets: Ticket[];
  pagination: Pagination;
}

export function useTickets(filters: TicketFilters = {}) {
  const { page = 1, limit = 20, status, priority, search } = filters;

  const params = new URLSearchParams();
  params.set('page', String(page));
  params.set('limit', String(limit));
  if (status) params.set('status', status);
  if (priority) params.set('priority', priority);
  if (search) params.set('search', search);

  return useQuery({
    queryKey: queryKeys.tickets.list({ page, limit, status, priority, search }),
    queryFn: () =>
      browserFetch<TicketListResponse>(`/api/v1/tickets?${params.toString()}`).then((r) => {
        if (!r.ok) throw Object.assign(new Error(r.message), { status: r.status });
        return r.data;
      }),
    placeholderData: (prev) => prev,
  });
}

export function useTicket(id: string) {
  return useQuery({
    queryKey: queryKeys.tickets.detail(id),
    queryFn: () =>
      browserFetch<{ ticket: Ticket }>(`/api/v1/tickets/${id}`).then((r) => {
        if (!r.ok) throw Object.assign(new Error(r.message), { status: r.status });
        return r.data.ticket;
      }),
    enabled: Boolean(id),
  });
}

export function useAssignTicket() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ id, agentId }: { id: string; agentId: string | null }) =>
      browserFetch<{ ticket: Ticket }>(`/api/v1/tickets/${id}/assign`, {
        method: 'PATCH',
        body: { agentId },
      }).then((r) => {
        if (!r.ok) throw Object.assign(new Error(r.message), { status: r.status });
        return r.data.ticket;
      }),
    onSuccess: (_data, { id }) => {
      qc.invalidateQueries({ queryKey: queryKeys.tickets.detail(id) });
      qc.invalidateQueries({ queryKey: queryKeys.tickets.all });
    },
  });
}

export function useChangeTicketStatus() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      browserFetch<{ ticket: Ticket }>(`/api/v1/tickets/${id}/status`, {
        method: 'PATCH',
        body: { status },
      }).then((r) => {
        if (!r.ok) throw Object.assign(new Error(r.message), { status: r.status });
        return r.data.ticket;
      }),

    onMutate: async ({ id, status }) => {
      // Optimistic update
      await qc.cancelQueries({ queryKey: queryKeys.tickets.detail(id) });
      const previous = qc.getQueryData<Ticket>(queryKeys.tickets.detail(id));
      qc.setQueryData<Ticket>(queryKeys.tickets.detail(id), (old) =>
        old ? { ...old, status: status as Ticket['status'] } : old
      );
      return { previous, id };
    },

    onError: (_err, { id }, ctx) => {
      // Rollback on failure
      if (ctx?.previous) {
        qc.setQueryData(queryKeys.tickets.detail(id), ctx.previous);
      }
    },

    onSettled: (_data, _err, { id }) => {
      qc.invalidateQueries({ queryKey: queryKeys.tickets.detail(id) });
      qc.invalidateQueries({ queryKey: queryKeys.tickets.all });
    },
  });
}
