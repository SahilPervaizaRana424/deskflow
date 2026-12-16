'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { formatRelative } from '@/lib/utils/format';
import { useComments, useAddComment } from '@/hooks/use-comments';
import { addCommentSchema, type AddCommentFormValues } from '@/schemas/ticket';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import type { User } from '@/types';

interface CommentsSectionProps {
  ticketId: string;
  user: User;
}

export function CommentsSection({ ticketId, user }: CommentsSectionProps) {
  const { data: comments, isLoading } = useComments(ticketId);
  const addComment = useAddComment(ticketId);
  const isAgentOrAdmin = user.role === 'admin' || user.role === 'agent';

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AddCommentFormValues>({
    resolver: zodResolver(addCommentSchema),
    defaultValues: { isInternal: false },
  });

  const onSubmit = async (values: AddCommentFormValues) => {
    try {
      await addComment.mutateAsync(values);
      toast.success('Comment added');
      reset();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
      <div className="border-b border-slate-200 dark:border-slate-700 px-4 py-3">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Comments {comments ? `(${comments.length})` : ''}
        </h3>
      </div>

      {/* Comment list */}
      <div className="divide-y divide-slate-100 dark:divide-slate-700">
        {isLoading && (
          <div className="p-4 space-y-3">
            {[1, 2].map((i) => (
              <div key={i} className="flex gap-3">
                <Skeleton className="h-8 w-8 rounded-full shrink-0" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-1/4" />
                  <Skeleton className="h-12 w-full" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!isLoading && comments?.length === 0 && (
          <div className="p-6 text-center text-sm text-slate-400">
            No comments yet. Be the first to reply.
          </div>
        )}

        {comments?.map((comment) => (
          <div
            key={comment._id}
            className={`p-4 ${comment.isInternal ? 'bg-amber-50/50 dark:bg-amber-950/10' : ''}`}
          >
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                {comment.author.name.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {comment.author.name}
                  </span>
                  {comment.isInternal && (
                    <Badge variant="warning" className="text-xs">Internal</Badge>
                  )}
                  <span className="text-xs text-slate-400">{formatRelative(comment.createdAt)}</span>
                </div>
                <p className="mt-1 text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                  {comment.body}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add comment form */}
      <div className="border-t border-slate-200 dark:border-slate-700 p-4">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-3">
          <Textarea
            id={`comment-body-${ticketId}`}
            placeholder="Add a comment…"
            rows={3}
            error={errors.body?.message}
            {...register('body')}
          />
          <div className="flex items-center justify-between gap-3">
            {isAgentOrAdmin && (
              <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400 cursor-pointer">
                <input
                  type="checkbox"
                  className="rounded border-slate-300 dark:border-slate-600"
                  {...register('isInternal')}
                />
                Internal note
              </label>
            )}
            <div className="ml-auto">
              <Button type="submit" size="sm" loading={isSubmitting || addComment.isPending}>
                Post Comment
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
