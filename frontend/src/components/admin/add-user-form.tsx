'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { addUserSchema, type AddUserFormValues } from '@/schemas/ticket';
import { browserFetch } from '@/lib/api/browser-client';
import { queryKeys } from '@/lib/query-keys';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';

interface AddUserFormProps {
  onSuccess?: () => void;
  onCancel?: () => void;
}

export function AddUserForm({ onSuccess, onCancel }: AddUserFormProps) {
  const qc = useQueryClient();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<AddUserFormValues>({
    resolver: zodResolver(addUserSchema),
    defaultValues: { role: 'customer' },
  });

  const onSubmit = async (values: AddUserFormValues) => {
    const result = await browserFetch('auth/users', {
      method: 'POST',
      body: values,
    });

    if (!result.ok) {
      toast.error(result.message);
      return;
    }

    toast.success(`${values.name} has been added to your workspace`);
    qc.invalidateQueries({ queryKey: queryKeys.users.all });
    reset();
    onSuccess?.();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <Input
        id="name"
        label="Full Name"
        placeholder="Jane Smith"
        error={errors.name?.message}
        {...register('name')}
      />
      <Input
        id="email"
        type="email"
        label="Email Address"
        placeholder="jane@company.com"
        error={errors.email?.message}
        {...register('email')}
      />
      <Input
        id="password"
        type="password"
        label="Temporary Password"
        placeholder="Min. 8 characters"
        error={errors.password?.message}
        {...register('password')}
      />
      <Select
        id="role"
        label="Role"
        error={errors.role?.message}
        {...register('role')}
      >
        <option value="customer">Customer</option>
        <option value="agent">Agent</option>
      </Select>

      <div className="flex justify-end gap-3 pt-2">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
        )}
        <Button type="submit" loading={isSubmitting}>
          Add User
        </Button>
      </div>
    </form>
  );
}
