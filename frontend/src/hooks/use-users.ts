'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { browserFetch } from '@/lib/api/browser-client';
import { queryKeys } from '@/lib/query-keys';
import type { User, Pagination } from '@/types';

interface UsersListResponse {
  users: User[];
  pagination: Pagination;
}

export function useUsers(filters: { page?: number; role?: string } = {}) {
  const { page = 1, role } = filters;
  const params = new URLSearchParams();
  params.set('page', String(page));
  if (role) params.set('role', role);

  return useQuery({
    queryKey: queryKeys.users.list({ page, role }),
    queryFn: () =>
      browserFetch<UsersListResponse>(`/api/v1/users?${params.toString()}`).then((r) => {
        if (!r.ok) throw Object.assign(new Error(r.message), { status: r.status });
        return r.data;
      }),
    placeholderData: (prev) => prev,
  });
}

export function useChangeRole() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ id, role }: { id: string; role: string }) =>
      browserFetch<{ user: User }>(`/api/v1/users/${id}/role`, {
        method: 'PATCH',
        body: { role },
      }).then((r) => {
        if (!r.ok) throw new Error(r.message);
        return r.data.user;
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.users.all });
    },
  });
}
