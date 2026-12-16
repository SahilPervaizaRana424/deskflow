import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth/session';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { UsersClient } from './users-client';

export const metadata: Metadata = { title: 'User Management' };

export default async function AdminUsersPage() {
  const session = await getSession();
  if (!session) redirect('/login');

  // Server-side authorization check — not just middleware
  if (session.user.role !== 'admin') {
    redirect('/403');
  }

  return (
    <DashboardShell user={session.user} pageTitle="User Management">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Team Members</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Manage roles and access for everyone in your workspace.
        </p>
      </div>
      <UsersClient currentUserId={session.user._id} />
    </DashboardShell>
  );
}
