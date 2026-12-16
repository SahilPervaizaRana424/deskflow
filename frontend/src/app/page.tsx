import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Zap, Ticket, Users, BarChart3, Shield, ArrowRight,
  CheckCircle2, MessageSquare, Bell, Globe
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'DeskFlow — Professional Helpdesk for Modern Teams',
  description:
    'Multi-tenant SaaS helpdesk that scales with your team. Manage support tickets, automate workflows, and delight customers.',
};

// Static generation — no dynamic data
export const dynamic = 'force-static';

const FEATURES = [
  {
    icon: Ticket,
    title: 'Smart Ticket Management',
    desc: 'Prioritise, assign and track every support request with a clean, powerful interface.',
  },
  {
    icon: Users,
    title: 'Multi-tenant Teams',
    desc: 'Each company gets their own isolated workspace — agents, customers and admins fully separated.',
  },
  {
    icon: Bell,
    title: 'Real-time Updates',
    desc: 'Socket.IO-powered live notifications keep every agent in sync the moment something changes.',
  },
  {
    icon: BarChart3,
    title: 'Actionable Analytics',
    desc: 'See ticket volume, resolution time and agent performance at a glance.',
  },
  {
    icon: Shield,
    title: 'Role-based Access',
    desc: 'Admins, agents and customers each see exactly what they need — nothing more.',
  },
  {
    icon: MessageSquare,
    title: 'Threaded Comments',
    desc: 'Internal notes and customer-facing replies in one clear timeline per ticket.',
  },
];

const STEPS = [
  { step: '01', title: 'Register your company', desc: 'Create a free workspace in under 60 seconds.' },
  { step: '02', title: 'Invite your team', desc: 'Add agents and set roles — admin, agent or customer.' },
  { step: '03', title: 'Start resolving', desc: 'Tickets flow in, agents act, customers are happy.' },
];

const PLAN_HIGHLIGHTS = [
  { name: 'Free', price: '$0', note: 'per month', cta: 'Get started free', href: '/register' },
  { name: 'Pro', price: '$29', note: 'per month', cta: 'Start free trial', href: '/register', highlight: true },
  { name: 'Enterprise', price: 'Custom', note: 'billed annually', cta: 'Contact sales', href: '/pricing' },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* ── Nav ── */}
      <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-950/80 backdrop-blur-sm">
        <nav className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600">
              <Zap className="h-4 w-4 text-white" />
            </div>
            <span className="font-bold text-slate-900 dark:text-white">DeskFlow</span>
          </Link>
          <div className="hidden items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-400 sm:flex">
            <Link href="/pricing" className="hover:text-slate-900 dark:hover:text-white transition-colors">Pricing</Link>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors"
            >
              Log in
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-blue-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
            >
              Get started
            </Link>
          </div>
        </nav>
      </header>

      {/* ── Hero ── */}
      <section className="relative mx-auto max-w-6xl px-4 py-24 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/40 px-3 py-1 text-xs font-medium text-blue-700 dark:text-blue-400 mb-6">
          <span className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-pulse" />
          Now with real-time ticket updates
        </div>
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
          Support tickets that{' '}
          <span className="text-blue-600">actually get resolved</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-600 dark:text-slate-400">
          DeskFlow gives your team a professional helpdesk — multi-tenant, role-based,
          real-time — ready in minutes.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/register"
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition-colors shadow-lg shadow-blue-200 dark:shadow-blue-950"
          >
            Start for free <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/pricing"
            className="flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 px-6 py-3 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            View pricing
          </Link>
        </div>
      </section>

      {/* ── Dashboard preview placeholder ── */}
      <section className="mx-auto max-w-5xl px-4 pb-16">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-6 shadow-xl">
          <div className="mb-4 flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-red-400" />
            <span className="h-3 w-3 rounded-full bg-yellow-400" />
            <span className="h-3 w-3 rounded-full bg-green-400" />
            <span className="ml-4 text-xs text-slate-400">dashboard.deskflow.app</span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(['Open', 'In Progress', 'Resolved', 'Closed'] as const).map((s, i) => (
              <div key={s} className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-4">
                <p className="text-xs text-slate-500 dark:text-slate-400">{s}</p>
                <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                  {[42, 17, 128, 65][i]}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-3 h-32 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-4 flex items-center justify-center">
            <BarChart3 className="h-16 w-16 text-blue-200 dark:text-blue-900" />
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section className="bg-slate-50 dark:bg-slate-900 py-20">
        <div className="mx-auto max-w-6xl px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold tracking-tight">Everything your support team needs</h2>
            <p className="mt-3 text-slate-600 dark:text-slate-400">
              Built on a solid foundation of modern web technologies.
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-5 hover:shadow-md transition-shadow"
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-900/30">
                  <Icon className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                </div>
                <h3 className="font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section className="py-20 mx-auto max-w-6xl px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold tracking-tight">Up and running in minutes</h2>
        </div>
        <div className="grid gap-8 sm:grid-cols-3">
          {STEPS.map(({ step, title, desc }) => (
            <div key={step} className="text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-600 text-white font-bold text-sm">
                {step}
              </div>
              <h3 className="font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Pricing preview ── */}
      <section className="bg-slate-50 dark:bg-slate-900 py-20">
        <div className="mx-auto max-w-6xl px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold tracking-tight">Simple, transparent pricing</h2>
            <p className="mt-3 text-slate-600 dark:text-slate-400">No hidden fees. Cancel any time.</p>
          </div>
          <div className="grid gap-6 sm:grid-cols-3">
            {PLAN_HIGHLIGHTS.map(({ name, price, note, cta, href, highlight }) => (
              <div
                key={name}
                className={`rounded-2xl border p-6 ${
                  highlight
                    ? 'border-blue-500 bg-blue-600 text-white shadow-xl shadow-blue-200 dark:shadow-blue-950'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800'
                }`}
              >
                <p className={`text-sm font-medium ${highlight ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'}`}>
                  {name}
                </p>
                <p className={`mt-2 text-4xl font-extrabold ${highlight ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
                  {price}
                </p>
                <p className={`text-xs ${highlight ? 'text-blue-200' : 'text-slate-400'}`}>{note}</p>
                <Link
                  href={href}
                  className={`mt-5 flex items-center justify-center rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                    highlight
                      ? 'bg-white text-blue-600 hover:bg-blue-50'
                      : 'bg-blue-600 text-white hover:bg-blue-700'
                  }`}
                >
                  {cta}
                </Link>
              </div>
            ))}
          </div>
          <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
            See full plan details on the{' '}
            <Link href="/pricing" className="text-blue-600 dark:text-blue-400 hover:underline">
              pricing page
            </Link>
          </p>
        </div>
      </section>

      {/* ── Final CTA ── */}
      <section className="py-20 mx-auto max-w-4xl px-4 text-center">
        <h2 className="text-3xl font-bold tracking-tight">
          Ready to transform your support workflow?
        </h2>
        <p className="mt-4 text-slate-600 dark:text-slate-400">
          Join teams already using DeskFlow to deliver faster, smarter support.
        </p>
        <Link
          href="/register"
          className="mt-8 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-8 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition-colors shadow-lg shadow-blue-200 dark:shadow-blue-950"
        >
          Create your free workspace <ArrowRight className="h-4 w-4" />
        </Link>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-slate-200 dark:border-slate-800 py-8">
        <div className="mx-auto max-w-6xl px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded bg-blue-600">
              <Zap className="h-3.5 w-3.5 text-white" />
            </div>
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">DeskFlow</span>
          </div>
          <div className="flex items-center gap-4 text-sm text-slate-500 dark:text-slate-400">
            <Link href="/pricing" className="hover:text-slate-900 dark:hover:text-white transition-colors">Pricing</Link>
            <Link href="/login" className="hover:text-slate-900 dark:hover:text-white transition-colors">Login</Link>
            <Link href="/register" className="hover:text-slate-900 dark:hover:text-white transition-colors">Register</Link>
          </div>
          <p className="flex items-center gap-1 text-xs text-slate-400">
            <Globe className="h-3.5 w-3.5" />
            © {new Date().getFullYear()} DeskFlow. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
