import type { Metadata } from 'next';
import Link from 'next/link';
import { ShieldX } from 'lucide-react';

export const metadata: Metadata = { title: '403 – Forbidden' };

export default function ForbiddenPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 text-center px-4">
      <ShieldX className="h-16 w-16 text-red-500 mb-6" />
      <h1 className="text-4xl font-extrabold text-slate-900 dark:text-white">403</h1>
      <p className="mt-2 text-lg font-semibold text-slate-700 dark:text-slate-300">Access Forbidden</p>
      <p className="mt-2 max-w-sm text-sm text-slate-500 dark:text-slate-400">
        You don&apos;t have permission to view this page. This area is restricted to administrators only.
      </p>
      <div className="mt-8 flex gap-3">
        <Link
          href="/dashboard"
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
        >
          Go to Dashboard
        </Link>
        <Link
          href="/tickets"
          className="rounded-lg border border-slate-300 dark:border-slate-600 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          My Tickets
        </Link>
      </div>
    </div>
  );
}
