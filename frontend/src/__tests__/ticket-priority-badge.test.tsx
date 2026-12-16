import { render, screen } from '@testing-library/react';
import { TicketPriorityBadge } from '@/components/tickets/ticket-priority-badge';

describe('TicketPriorityBadge', () => {
  it.each([
    ['low', 'Low'],
    ['medium', 'Medium'],
    ['high', 'High'],
    ['urgent', 'Urgent'],
  ] as const)('renders correct label for %s priority', (priority, label) => {
    render(<TicketPriorityBadge priority={priority} />);
    expect(screen.getByText(label)).toBeInTheDocument();
  });
});
