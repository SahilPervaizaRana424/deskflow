import { Badge } from '@/components/ui/badge';
import type { TicketPriority } from '@/types';

const PRIORITY_CONFIG: Record<TicketPriority, { label: string; variant: 'default' | 'info' | 'warning' | 'error' }> = {
  low: { label: 'Low', variant: 'default' },
  medium: { label: 'Medium', variant: 'info' },
  high: { label: 'High', variant: 'warning' },
  urgent: { label: 'Urgent', variant: 'error' },
};

export function TicketPriorityBadge({ priority }: { priority: TicketPriority }) {
  const { label, variant } = PRIORITY_CONFIG[priority] ?? { label: priority, variant: 'default' };
  return <Badge variant={variant}>{label}</Badge>;
}
