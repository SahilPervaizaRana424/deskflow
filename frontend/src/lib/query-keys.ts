export const queryKeys = {
  tickets: {
    all: ['tickets'] as const,
    list: (filters: Record<string, unknown>) => ['tickets', 'list', filters] as const,
    detail: (id: string) => ['tickets', 'detail', id] as const,
  },
  comments: {
    byTicket: (ticketId: string) => ['comments', ticketId] as const,
  },
  users: {
    all: ['users'] as const,
    list: (filters: Record<string, unknown>) => ['users', 'list', filters] as const,
  },
  stats: ['stats'] as const,
};
