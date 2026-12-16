'use client';

import { Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ThemeSwitcher } from '@/components/ui/theme-switcher';
import type { User } from '@/types';

interface NavbarProps {
  user: User;
  pageTitle?: string;
  onMobileMenuOpen?: () => void;
}

export function Navbar({ user, pageTitle, onMobileMenuOpen }: NavbarProps) {
  return (
    <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-slate-200 bg-white/80 backdrop-blur-sm dark:border-slate-700 dark:bg-slate-900/80 px-4">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          onClick={onMobileMenuOpen}
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </Button>
        {pageTitle && (
          <h1 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {pageTitle}
          </h1>
        )}
      </div>

      <div className="flex items-center gap-2">
        <ThemeSwitcher />
        <div className="flex items-center gap-2 rounded-lg px-2 py-1">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white select-none">
            {user.name.charAt(0).toUpperCase()}
          </div>
          <span className="hidden text-sm font-medium text-slate-700 dark:text-slate-300 sm:block">
            {user.name}
          </span>
        </div>
      </div>
    </header>
  );
}
