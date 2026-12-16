import { render, screen } from '@testing-library/react';
import { Sidebar } from '@/components/layout/sidebar';

// Mock next/navigation
jest.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
  useRouter: () => ({ push: jest.fn() }),
}));

const baseUser = {
  _id: '1',
  name: 'Test User',
  email: 'test@example.com',
  isActive: true,
  tenantId: 'tenant1',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe('Sidebar role-based navigation', () => {
  it('shows Users link to admin', () => {
    render(<Sidebar user={{ ...baseUser, role: 'admin' }} />);
    expect(screen.getByText('Users')).toBeInTheDocument();
  });

  it('hides Users link from agent', () => {
    render(<Sidebar user={{ ...baseUser, role: 'agent' }} />);
    expect(screen.queryByText('Users')).not.toBeInTheDocument();
  });

  it('hides Users link from customer', () => {
    render(<Sidebar user={{ ...baseUser, role: 'customer' }} />);
    expect(screen.queryByText('Users')).not.toBeInTheDocument();
  });

  it('shows Dashboard link to all roles', () => {
    for (const role of ['admin', 'agent', 'customer'] as const) {
      const { unmount } = render(<Sidebar user={{ ...baseUser, role }} />);
      expect(screen.getByText('Dashboard')).toBeInTheDocument();
      unmount();
    }
  });
});
