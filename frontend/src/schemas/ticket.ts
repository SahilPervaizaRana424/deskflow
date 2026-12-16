import { z } from 'zod';

export const createTicketSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(200),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  priority: z.enum(['low', 'medium', 'high', 'urgent']),
  tags: z.string().optional(),
});

export type CreateTicketFormValues = z.infer<typeof createTicketSchema>;

export const addCommentSchema = z.object({
  body: z.string().min(1, 'Comment cannot be empty'),
  isInternal: z.boolean(),
});

export type AddCommentFormValues = z.infer<typeof addCommentSchema>;

export const changeRoleSchema = z.object({
  role: z.enum(['admin', 'agent', 'customer']),
});

export type ChangeRoleFormValues = z.infer<typeof changeRoleSchema>;

export const addUserSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  role: z.enum(['agent', 'customer']),
});

export type AddUserFormValues = z.infer<typeof addUserSchema>;
