'use client';

import { useState, type ReactNode } from 'react';
import { Sidebar } from './sidebar';
import { Navbar } from './navbar';
import type { User } from '@/types';

interface DashboardShellProps {
  user: User;
  pageTitle?: string;
  children: ReactNode;
}

export function DashboardShell({ user, pageTitle, children }: DashboardShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-slate-950">
      <Sidebar
        user={user}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />
      <div className="flex flex-1 flex-col overflow-hidden lg:pl-0">
        <Navbar
          user={user}
          pageTitle={pageTitle}
          onMobileMenuOpen={() => setMobileOpen(true)}
        />
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
