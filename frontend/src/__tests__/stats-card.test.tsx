import { render, screen } from '@testing-library/react';
import { StatsCard } from '@/components/dashboard/stats-card';
import { Ticket } from 'lucide-react';

describe('StatsCard', () => {
  it('renders title and value', () => {
    render(<StatsCard title="Open Tickets" value={42} icon={Ticket} />);
    expect(screen.getByText('Open Tickets')).toBeInTheDocument();
    expect(screen.getByText('42')).toBeInTheDocument();
  });

  it('formats large numbers with locale separators', () => {
    render(<StatsCard title="Total" value={1234} icon={Ticket} />);
    expect(screen.getByText('1,234')).toBeInTheDocument();
  });

  it('renders zero without crashing', () => {
    render(<StatsCard title="Resolved" value={0} icon={Ticket} />);
    expect(screen.getByText('0')).toBeInTheDocument();
  });
});
