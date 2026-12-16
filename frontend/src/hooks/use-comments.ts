'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { browserFetch } from '@/lib/api/browser-client';
import { queryKeys } from '@/lib/query-keys';
import type { Comment } from '@/types';

export function useComments(ticketId: string) {
  return useQuery({
    queryKey: queryKeys.comments.byTicket(ticketId),
    queryFn: () =>
      browserFetch<{ comments: Comment[] }>(`/api/v1/tickets/${ticketId}/comments`).then((r) => {
        if (!r.ok) throw new Error(r.message);
        return r.data.comments;
      }),
    enabled: Boolean(ticketId),
  });
}

export function useAddComment(ticketId: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (body: { body: string; isInternal: boolean }) =>
      browserFetch<{ comment: Comment }>(`/api/v1/tickets/${ticketId}/comments`, {
        method: 'POST',
        body,
      }).then((r) => {
        if (!r.ok) throw new Error(r.message);
        return r.data.comment;
      }),

    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.comments.byTicket(ticketId) });
    },
  });
}
