'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { registerCompanySchema, type RegisterCompanyFormValues } from '@/schemas/auth';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export function RegisterForm() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterCompanyFormValues>({
    resolver: zodResolver(registerCompanySchema),
  });

  const onSubmit = async (values: RegisterCompanyFormValues) => {
    setServerError('');
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { confirmPassword, ...payload } = values;

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setServerError(data.message ?? 'Registration failed');
        return;
      }

      toast.success('Company registered! Please sign in.');
      router.push(`/login?slug=${values.companySlug}`);
    } catch {
      setServerError('Network error — please try again');
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <Input
        id="companyName"
        label="Company Name"
        placeholder="Acme Corp"
        error={errors.companyName?.message}
        {...register('companyName')}
      />
      <div className="flex flex-col gap-1">
        <Input
          id="companySlug"
          label="Company Slug"
          placeholder="acme-corp"
          error={errors.companySlug?.message}
          {...register('companySlug')}
        />
        <p className="text-xs text-slate-400">
          Lowercase letters, numbers and hyphens only. Used to identify your workspace.
        </p>
      </div>
      <Input
        id="name"
        label="Your Name"
        placeholder="Jane Smith"
        autoComplete="name"
        error={errors.name?.message}
        {...register('name')}
      />
      <Input
        id="email"
        type="email"
        label="Work Email"
        placeholder="jane@acme.com"
        autoComplete="email"
        error={errors.email?.message}
        {...register('email')}
      />

      {/* Password */}
      <div className="flex flex-col gap-1">
        <label htmlFor="password" className="text-sm font-medium text-slate-700 dark:text-slate-300">
          Password
        </label>
        <div className="relative">
          <input
            id="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Min 8 characters"
            className={`h-9 w-full rounded-md border bg-white px-3 py-1 pr-10 text-sm shadow-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 dark:bg-slate-800 dark:text-slate-100 ${
              errors.password
                ? 'border-red-500 focus:ring-red-500'
                : 'border-slate-300 dark:border-slate-600 focus:ring-blue-500 focus:border-blue-500'
            }`}
            {...register('password')}
          />
          <button
            type="button"
            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {errors.password && (
          <p className="text-xs text-red-600 dark:text-red-400" role="alert">{errors.password.message}</p>
        )}
      </div>

      <Input
        id="confirmPassword"
        type="password"
        label="Confirm Password"
        placeholder="Re-enter password"
        autoComplete="new-password"
        error={errors.confirmPassword?.message}
        {...register('confirmPassword')}
      />

      {serverError && (
        <div
          className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-400"
          role="alert"
        >
          {serverError}
        </div>
      )}

      <Button type="submit" className="w-full" loading={isSubmitting}>
        {isSubmitting ? 'Creating workspace…' : 'Create workspace'}
      </Button>
    </form>
  );
}
