import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckCircle2, Zap, ArrowLeft } from 'lucide-react';
import type { Plan } from '@/types';

export const metadata: Metadata = {
  title: 'Pricing',
  description: 'Simple, transparent pricing for teams of all sizes.',
};

// ISR — revalidate every 120 seconds
export const revalidate = 120;

async function getPlans(): Promise<Plan[]> {
  try {
    const res = await fetch(
      `${process.env.BACKEND_URL ?? 'http://localhost:3000'}/api/v1/plans`,
      { next: { revalidate: 120 } }
    );
    if (!res.ok) return [];
    const data = await res.json();
    return data.data?.plans ?? [];
  } catch {
    return [];
  }
}

function PricingCard({ plan, featured }: { plan: Plan; featured: boolean }) {
  const priceDisplay =
    plan.price === null ? 'Custom' : plan.price === 0 ? 'Free' : `$${plan.price}`;
  const periodDisplay = plan.billingPeriod === 'custom' ? '' : `/ ${plan.billingPeriod}`;

  return (
    <div
      className={`relative flex flex-col rounded-2xl border p-6 ${
        featured
          ? 'border-blue-500 bg-blue-600 text-white shadow-2xl shadow-blue-200 dark:shadow-blue-950'
          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800'
      }`}
    >
      {featured && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-amber-400 px-3 py-0.5 text-xs font-bold text-amber-900">
          Most Popular
        </span>
      )}

      <div>
        <p className={`text-sm font-medium ${featured ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'}`}>
          {plan.name}
        </p>
        <div className="mt-3 flex items-baseline gap-1">
          <span className={`text-4xl font-extrabold ${featured ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
            {priceDisplay}
          </span>
          {plan.price !== null && plan.price > 0 && (
            <span className={`text-sm ${featured ? 'text-blue-200' : 'text-slate-400'}`}>{periodDisplay}</span>
          )}
        </div>
        {plan.limits.agents !== null && (
          <p className={`mt-1 text-xs ${featured ? 'text-blue-200' : 'text-slate-400'}`}>
            Up to {plan.limits.agents} agents · {plan.limits.tickets?.toLocaleString()} tickets/month
          </p>
        )}
        {plan.limits.agents === null && (
          <p className={`mt-1 text-xs ${featured ? 'text-blue-200' : 'text-slate-400'}`}>
            Unlimited agents & tickets
          </p>
        )}
      </div>

      <ul className="mt-6 flex-1 space-y-3">
        {plan.features.map((f) => (
          <li key={f} className="flex items-start gap-2 text-sm">
            <CheckCircle2 className={`mt-0.5 h-4 w-4 shrink-0 ${featured ? 'text-blue-200' : 'text-emerald-500'}`} />
            <span className={featured ? 'text-blue-100' : 'text-slate-700 dark:text-slate-300'}>{f}</span>
          </li>
        ))}
      </ul>

      <Link
        href={plan.id === 'enterprise' ? '/login' : '/register'}
        className={`mt-8 flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
          featured
            ? 'bg-white text-blue-600 hover:bg-blue-50'
            : 'bg-blue-600 text-white hover:bg-blue-700'
        }`}
      >
        {plan.id === 'enterprise' ? 'Contact sales' : plan.price === 0 ? 'Get started free' : 'Start free trial'}
      </Link>
    </div>
  );
}

export default async function PricingPage() {
  const plans = await getPlans();

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950">
      {/* Nav */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600">
              <Zap className="h-4 w-4 text-white" />
            </div>
            <span className="font-bold text-slate-900 dark:text-white">DeskFlow</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white">Log in</Link>
            <Link href="/register" className="rounded-lg bg-blue-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-700">Get started</Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-16">
        <Link href="/" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 mb-8">
          <ArrowLeft className="h-4 w-4" /> Back to home
        </Link>

        <div className="text-center mb-14">
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Pricing plans
          </h1>
          <p className="mt-4 text-lg text-slate-600 dark:text-slate-400">
            Start free. Scale when you&apos;re ready. No hidden fees.
          </p>
        </div>

        {plans.length === 0 ? (
          <div className="text-center py-16 text-slate-500 dark:text-slate-400">
            <p>Pricing information is temporarily unavailable. Please try again shortly.</p>
            <Link href="/register" className="mt-4 inline-block text-blue-600 hover:underline">
              Register anyway — it&apos;s free
            </Link>
          </div>
        ) : (
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3 items-stretch">
            {plans.map((plan) => (
              <PricingCard key={plan.id} plan={plan} featured={plan.id === 'pro'} />
            ))}
          </div>
        )}

        <p className="mt-12 text-center text-sm text-slate-500 dark:text-slate-400">
          All plans include 14-day free trial. No credit card required.
        </p>
      </main>
    </div>
  );
}
