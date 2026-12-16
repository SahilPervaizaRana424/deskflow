import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
  tenantSlug: z.string().min(2, 'Company slug is required').max(50)
    .regex(/^[a-z0-9-]+$/, 'Slug may only contain lowercase letters, numbers and hyphens'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerCompanySchema = z
  .object({
    companyName: z.string().min(2, 'Company name must be at least 2 characters').max(100),
    companySlug: z.string().min(2, 'Slug must be at least 2 characters').max(50)
      .regex(/^[a-z0-9-]+$/, 'Slug may only contain lowercase letters, numbers and hyphens'),
    name: z.string().min(2, 'Name must be at least 2 characters').max(80),
    email: z.string().email('Enter a valid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters').max(128),
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export type RegisterCompanyFormValues = z.infer<typeof registerCompanySchema>;
