import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Providers } from '@/providers';
import '@/styles/globals.css';

export const metadata: Metadata = {
  title: { default: 'DeskFlow', template: '%s | DeskFlow' },
  description: 'Professional multi-tenant helpdesk — manage support tickets at scale.',
  keywords: ['helpdesk', 'support tickets', 'customer support', 'SaaS'],
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
