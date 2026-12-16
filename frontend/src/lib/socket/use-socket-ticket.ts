'use client';

import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getSocket } from './socket-client';
import { queryKeys } from '@/lib/query-keys';
import type { Ticket } from '@/types';

interface StatusChangedPayload {
  ticketId: string;
  from: string;
  to: Ticket['status'];
  _at: string;
}

interface TicketUpdatedPayload {
  ticketId: string;
  changes: Partial<Ticket>;
  _at: string;
}

export function useSocketTicket(ticketId: string, accessToken: string) {
  const qc = useQueryClient();
  const subscribedRef = useRef(false);

  useEffect(() => {
    if (!ticketId || !accessToken) return;

    const socket = getSocket(accessToken);

    const onConnect = () => {
      if (!subscribedRef.current) {
        socket.emit('ticket:subscribe', ticketId);
        subscribedRef.current = true;
      }
    };

    const onStatusChanged = (payload: StatusChangedPayload) => {
      if (payload.ticketId !== ticketId) return;
      qc.setQueryData<Ticket>(queryKeys.tickets.detail(ticketId), (old) =>
        old ? { ...old, status: payload.to } : old
      );
      qc.invalidateQueries({ queryKey: queryKeys.tickets.all });
    };

    const onTicketUpdated = (payload: TicketUpdatedPayload) => {
      if (payload.ticketId !== ticketId) return;
      qc.setQueryData<Ticket>(queryKeys.tickets.detail(ticketId), (old) =>
        old ? { ...old, ...payload.changes } : old
      );
    };

    if (socket.connected) {
      onConnect();
    }

    socket.on('connect', onConnect);
    socket.on('ticket:status_changed', onStatusChanged);
    socket.on('ticket:updated', onTicketUpdated);

    return () => {
      socket.off('connect', onConnect);
      socket.off('ticket:status_changed', onStatusChanged);
      socket.off('ticket:updated', onTicketUpdated);
      socket.emit('ticket:unsubscribe', ticketId);
      subscribedRef.current = false;
    };
  }, [ticketId, accessToken, qc]);
}
