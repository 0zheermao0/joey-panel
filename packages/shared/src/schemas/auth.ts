import { z } from 'zod';

export const loginRequestSchema = z.object({
  password: z.string().min(1).max(256),
});

export const passwordChangeRequestSchema = z.object({
  currentPassword: z.string().min(1).max(256),
  newPassword: z.string().min(8).max(256),
});

export const authUserSchema = z.object({
  username: z.string(),
});

export const meResponseSchema = z.object({
  authenticated: z.boolean(),
  user: authUserSchema.nullable(),
  csrfToken: z.string().nullable(),
  needsSetup: z.boolean().optional(),
});

export const loginResponseSchema = z.object({
  ok: z.literal(true),
  user: authUserSchema,
  csrfToken: z.string(),
});

export type LoginRequest = z.infer<typeof loginRequestSchema>;
export type PasswordChangeRequest = z.infer<typeof passwordChangeRequestSchema>;
export type MeResponse = z.infer<typeof meResponseSchema>;
export type LoginResponse = z.infer<typeof loginResponseSchema>;
