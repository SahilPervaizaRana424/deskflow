import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useTickets } from '@/hooks/use-tickets';
import type { ReactNode } from 'react';

// Mock the browser client
jest.mock('@/lib/api/browser-client', () => ({
  browserFetch: jest.fn(),
}));

import { browserFetch } from '@/lib/api/browser-client';
const mockBrowserFetch = browserFetch as jest.MockedFunction<typeof browserFetch>;

const mockTickets = [
  {
    _id: 'ticket1',
    title: 'Test Ticket',
    description: 'A test ticket',
    status: 'open' as const,
    priority: 'medium' as const,
    createdBy: { _id: 'user1', name: 'Alice', email: 'alice@test.com' },
    assignedTo: null,
    tags: [],
    resolvedAt: null,
    closedAt: null,
    tenantId: 'tenant1',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

function wrapper({ children }: { children: ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

describe('useTickets hook', () => {
  beforeEach(() => {
    mockBrowserFetch.mockReset();
  });

  it('returns tickets on success', async () => {
    mockBrowserFetch.mockResolvedValue({
      ok: true,
      status: 200,
      data: { tickets: mockTickets, pagination: { page: 1, limit: 20, total: 1, totalPages: 1 } },
    });

    const { result } = renderHook(() => useTickets(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.tickets).toHaveLength(1);
    expect(result.current.data?.tickets[0].title).toBe('Test Ticket');
  });

  it('returns error when API fails', async () => {
    mockBrowserFetch.mockResolvedValue({
      ok: false,
      status: 500,
      message: 'Internal server error',
    });

    const { result } = renderHook(() => useTickets(), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
