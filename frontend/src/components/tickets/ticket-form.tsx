'use client';

import { useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { createTicketSchema, type CreateTicketFormValues } from '@/schemas/ticket';
import { createTicketAction } from '@/lib/actions/ticket-actions';
import { queryKeys } from '@/lib/query-keys';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';

interface TicketFormProps {
  onSuccess?: () => void;
  onCancel?: () => void;
}

export function TicketForm({ onSuccess, onCancel }: TicketFormProps) {
  const qc = useQueryClient();
  const [isPending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<CreateTicketFormValues>({
    resolver: zodResolver(createTicketSchema),
    defaultValues: { priority: 'medium' },
  });

  const busy = isSubmitting || isPending;

  const onSubmit = (values: CreateTicketFormValues) => {
    startTransition(async () => {
      const tags = values.tags
        ? values.tags.split(',').map((t) => t.trim()).filter(Boolean)
        : [];

      const result = await createTicketAction({
        title: values.title,
        description: values.description,
        priority: values.priority,
        tags,
      });

      if (!result.ok) {
        toast.error(result.message);
        return;
      }

      toast.success('Ticket created successfully');
      qc.invalidateQueries({ queryKey: queryKeys.tickets.all });
      reset();
      onSuccess?.();
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <Input
        id="title"
        label="Title"
        placeholder="Brief summary of the issue"
        error={errors.title?.message}
        {...register('title')}
      />
      <Textarea
        id="description"
        label="Description"
        placeholder="Describe the issue in detail…"
        rows={4}
        error={errors.description?.message}
        {...register('description')}
      />
      <Select
        id="priority"
        label="Priority"
        error={errors.priority?.message}
        {...register('priority')}
      >
        <option value="low">Low</option>
        <option value="medium">Medium</option>
        <option value="high">High</option>
        <option value="urgent">Urgent</option>
      </Select>
      <Input
        id="tags"
        label="Tags (optional)"
        placeholder="billing, bug, feature-request"
        error={errors.tags?.message}
        {...register('tags')}
      />

      <div className="flex justify-end gap-3 pt-2">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
        )}
        <Button type="submit" loading={busy}>
          Create Ticket
        </Button>
      </div>
    </form>
  );
}
