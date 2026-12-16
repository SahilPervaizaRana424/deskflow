'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { ChevronLeft, ChevronRight, AlertCircle, Users, UserPlus } from 'lucide-react';
import { useUsers, useChangeRole } from '@/hooks/use-users';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Dialog } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { SkeletonRow } from '@/components/ui/skeleton';
import { AddUserForm } from '@/components/admin/add-user-form';
import { formatDate } from '@/lib/utils/format';
import type { User, UserRole } from '@/types';

const ROLE_VARIANT: Record<UserRole, 'info' | 'warning' | 'default'> = {
  admin: 'warning',
  agent: 'info',
  customer: 'default',
};

function RoleConfirmDialog({
  user,
  newRole,
  onConfirm,
  onCancel,
  isPending,
}: {
  user: User;
  newRole: UserRole;
  onConfirm: () => void;
  onCancel: () => void;
  isPending: boolean;
}) {
  return (
    <Dialog
      open
      onClose={onCancel}
      title="Change Role"
      description={`You are about to change ${user.name}'s role.`}
    >
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
        Change <strong>{user.name}</strong> ({user.email}) from{' '}
        <strong className="capitalize">{user.role}</strong> to{' '}
        <strong className="capitalize">{newRole}</strong>?
      </p>
      <div className="flex justify-end gap-3">
        <Button variant="outline" onClick={onCancel} disabled={isPending}>
          Cancel
        </Button>
        <Button onClick={onConfirm} loading={isPending}>
          Confirm
        </Button>
      </div>
    </Dialog>
  );
}

export function UsersClient({ currentUserId }: { currentUserId: string }) {
  const [page, setPage] = useState(1);
  const [pending, setPending] = useState<{ user: User; role: UserRole } | null>(null);
  const [addUserOpen, setAddUserOpen] = useState(false);

  const { data, isLoading, isError } = useUsers({ page });
  const changeRole = useChangeRole();

  const handleRoleChange = (user: User, role: UserRole) => {
    if (role === user.role) return;
    setPending({ user, role });
  };

  const confirmRoleChange = async () => {
    if (!pending) return;
    try {
      await changeRole.mutateAsync({ id: pending.user._id, role: pending.role });
      toast.success(`${pending.user.name}'s role changed to ${pending.role}`);
      setPending(null);
    } catch (err) {
      toast.error((err as Error).message);
      setPending(null);
    }
  };

  return (
    <>
      {/* Add User button */}
      <div className="flex justify-end mb-4">
        <Button onClick={() => setAddUserOpen(true)}>
          <UserPlus className="h-4 w-4 mr-2" />
          Add User
        </Button>
      </div>

      {addUserOpen && (
        <Dialog
          open
          onClose={() => setAddUserOpen(false)}
          title="Add User to Workspace"
          description="Create a new account for a team member or customer."
        >
          <AddUserForm
            onSuccess={() => setAddUserOpen(false)}
            onCancel={() => setAddUserOpen(false)}
          />
        </Dialog>
      )}

      {isError && (
        <div className="mb-4 flex items-center gap-3 rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-4 text-sm text-red-700 dark:text-red-400">
          <AlertCircle className="h-4 w-4 shrink-0" />
          Failed to load users.
        </div>
      )}

      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 overflow-hidden">
        {isLoading ? (
          <div className="p-4 space-y-1">
            {Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} />)}
          </div>
        ) : !data?.users.length ? (
          <div className="p-12 text-center">
            <Users className="h-10 w-10 text-slate-300 mx-auto mb-3" />
            <p className="text-sm text-slate-500 dark:text-slate-400">No users found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700/50">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                    Name
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide hidden md:table-cell">
                    Email
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                    Role
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide hidden lg:table-cell">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide hidden xl:table-cell">
                    Joined
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                    Change Role
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {data.users.map((user) => (
                  <tr key={user._id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                          {user.name.charAt(0).toUpperCase()}
                        </div>
                        <span className="font-medium text-slate-900 dark:text-slate-100">
                          {user.name}
                          {user._id === currentUserId && (
                            <span className="ml-1 text-xs text-slate-400">(you)</span>
                          )}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400 hidden md:table-cell">
                      {user.email}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={ROLE_VARIANT[user.role]} className="capitalize">
                        {user.role}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell">
                      <Badge variant={user.isActive ? 'success' : 'error'}>
                        {user.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400 hidden xl:table-cell">
                      {formatDate(user.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      {user._id === currentUserId ? (
                        <span className="text-xs text-slate-400">—</span>
                      ) : (
                        <Select
                          className="w-32"
                          value={user.role}
                          onChange={(e) => handleRoleChange(user, e.target.value as UserRole)}
                          aria-label={`Change role for ${user.name}`}
                        >
                          <option value="admin">Admin</option>
                          <option value="agent">Agent</option>
                          <option value="customer">Customer</option>
                        </Select>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {data?.pagination && data.pagination.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm text-slate-600 dark:text-slate-400">
          <span>Page {data.pagination.page} of {data.pagination.totalPages}</span>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
              <ChevronLeft className="h-4 w-4" /> Prev
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= data.pagination.totalPages}
              onClick={() => setPage(p => p + 1)}
            >
              Next <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Confirmation dialog */}
      {pending && (
        <RoleConfirmDialog
          user={pending.user}
          newRole={pending.role}
          onConfirm={confirmRoleChange}
          onCancel={() => setPending(null)}
          isPending={changeRole.isPending}
        />
      )}
    </>
  );
}
