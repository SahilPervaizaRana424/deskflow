'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { useChangeTicketStatus } from '@/hooks/use-tickets';
import { Button } from '@/components/ui/button';
import { TicketStatusBadge } from './ticket-status-badge';
import { STATUS_TRANSITIONS, type TicketStatus } from '@/types';

interface StatusManagerProps {
  ticketId: string;
  currentStatus: TicketStatus;
}

const STATUS_LABELS: Record<TicketStatus, string> = {
  open: 'Open',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  closed: 'Closed',
};

export function StatusManager({ ticketId, currentStatus }: StatusManagerProps) {
  const changeStatus = useChangeTicketStatus();
  const [lastError, setLastError] = useState('');
  const allowedTransitions = STATUS_TRANSITIONS[currentStatus] ?? [];

  const handleChange = async (newStatus: TicketStatus) => {
    setLastError('');
    try {
      await changeStatus.mutateAsync({ id: ticketId, status: newStatus });
      toast.success(`Status changed to ${STATUS_LABELS[newStatus]}`);
    } catch (err) {
      const msg = (err as Error).message ?? 'Failed to change status';
      setLastError(msg);
      toast.error(msg);
    }
  };

  if (allowedTransitions.length === 0) {
    return (
      <div className="flex items-center gap-2">
        <TicketStatusBadge status={currentStatus} />
        <span className="text-xs text-slate-400">(no transitions available)</span>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <span className="text-sm text-slate-600 dark:text-slate-400">Current:</span>
        <TicketStatusBadge status={currentStatus} />
      </div>
      <div className="flex flex-wrap gap-2">
        {allowedTransitions.map((next) => (
          <Button
            key={next}
            variant="outline"
            size="sm"
            loading={changeStatus.isPending}
            onClick={() => handleChange(next)}
            disabled={changeStatus.isPending}
          >
            → {STATUS_LABELS[next]}
          </Button>
        ))}
      </div>
      {lastError && (
        <p className="text-xs text-red-600 dark:text-red-400" role="alert">{lastError}</p>
      )}
    </div>
  );
}
