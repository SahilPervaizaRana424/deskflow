import { Badge } from '@/components/ui/badge';
import type { TicketStatus } from '@/types';

const STATUS_CONFIG: Record<TicketStatus, { label: string; variant: 'info' | 'warning' | 'success' | 'default' }> = {
  open: { label: 'Open', variant: 'info' },
  in_progress: { label: 'In Progress', variant: 'warning' },
  resolved: { label: 'Resolved', variant: 'success' },
  closed: { label: 'Closed', variant: 'default' },
};

export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  const { label, variant } = STATUS_CONFIG[status] ?? { label: status, variant: 'default' };
  return <Badge variant={variant}>{label}</Badge>;
}
