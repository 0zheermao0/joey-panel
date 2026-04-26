import { z } from 'zod';

export const shortcutInputSchema = z.object({
  title: z.string().min(1).max(64),
  type: z.enum(['url', 'command', 'doc']),
  value: z.string().min(1).max(512),
  sortOrder: z.number().int().nonnegative().default(0),
});

export const watchedServiceInputSchema = z.object({
  serviceName: z.string().min(1).max(128),
});

export type ShortcutInput = z.infer<typeof shortcutInputSchema>;
export type WatchedServiceInput = z.infer<typeof watchedServiceInputSchema>;
