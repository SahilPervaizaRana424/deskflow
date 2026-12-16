'use client';

import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getSocket } from './socket-client';
import { queryKeys } from '@/lib/query-keys';

interface TicketCreatedPayload {
  ticket: { _id: string };
  _at: string;
}

export function useSocketTicketsList(accessToken: string) {
  const qc = useQueryClient();

  useEffect(() => {
    if (!accessToken) return;

    const socket = getSocket(accessToken);

    const onTicketCreated = (_payload: TicketCreatedPayload) => {
      qc.invalidateQueries({ queryKey: queryKeys.tickets.all });
    };

    const onTicketUpdated = () => {
      qc.invalidateQueries({ queryKey: queryKeys.tickets.all });
    };

    socket.on('ticket:created', onTicketCreated);
    socket.on('ticket:updated', onTicketUpdated);
    socket.on('ticket:status_changed', onTicketUpdated);

    return () => {
      socket.off('ticket:created', onTicketCreated);
      socket.off('ticket:updated', onTicketUpdated);
      socket.off('ticket:status_changed', onTicketUpdated);
    };
  }, [accessToken, qc]);
}
