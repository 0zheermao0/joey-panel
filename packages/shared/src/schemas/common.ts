import { z } from 'zod';

export const shortcutSchema = z.object({
  id: z.string(),
  title: z.string().min(1).max(64),
  type: z.enum(['url', 'command', 'doc']),
  value: z.string().min(1).max(512),
  sortOrder: z.number().int().nonnegative(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const watchedServiceSchema = z.object({
  id: z.string(),
  serviceName: z.string(),
  createdAt: z.string(),
});

export const cliHintsSchema = z.object({
  logs: z.string().optional(),
  restart: z.string().optional(),
  start: z.string().optional(),
  stop: z.string().optional(),
});

export const actionResponseSchema = z.object({
  ok: z.boolean(),
  message: z.string(),
  command: z.string().optional(),
});

export const logsResponseSchema = z.object({
  name: z.string(),
  tail: z.number().int(),
  lines: z.array(z.string()),
});

export const runtimeCapabilitySchema = z.object({
  available: z.boolean(),
  message: z.string(),
});

export const runtimeCapabilitiesSchema = z.object({
  docker: runtimeCapabilitySchema,
  systemd: runtimeCapabilitySchema,
  journal: runtimeCapabilitySchema,
});

export type Shortcut = z.infer<typeof shortcutSchema>;
export type WatchedService = z.infer<typeof watchedServiceSchema>;
export type CliHints = z.infer<typeof cliHintsSchema>;
export type ActionResponse = z.infer<typeof actionResponseSchema>;
export type LogsResponse = z.infer<typeof logsResponseSchema>;
export type RuntimeCapabilities = z.infer<typeof runtimeCapabilitiesSchema>;
