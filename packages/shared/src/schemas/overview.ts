import { z } from 'zod';
import { shortcutSchema } from './common.js';

export const anomalySchema = z.object({
  level: z.enum(['info', 'warn', 'critical']),
  code: z.string(),
  message: z.string(),
});

export const hostOverviewSchema = z.object({
  hostname: z.string(),
  os: z.string(),
  uptimeSec: z.number(),
  currentTime: z.string(),
  loadAvg: z.tuple([z.number(), z.number(), z.number()]),
  cpuPercent: z.number(),
  memoryPercent: z.number(),
  diskRootPercent: z.number(),
  cpuCores: z.number().int().positive(),
});

export const dockerOverviewSchema = z.object({
  available: z.boolean(),
  total: z.number().int().nonnegative(),
  running: z.number().int().nonnegative(),
  exited: z.number().int().nonnegative(),
  message: z.string().optional(),
});

export const servicesOverviewSchema = z.object({
  available: z.boolean(),
  watched: z.number().int().nonnegative(),
  failed: z.number().int().nonnegative(),
  message: z.string().optional(),
});

export const overviewResponseSchema = z.object({
  host: hostOverviewSchema,
  docker: dockerOverviewSchema,
  services: servicesOverviewSchema,
  anomalies: z.array(anomalySchema),
  shortcuts: z.array(shortcutSchema),
});

export type OverviewResponse = z.infer<typeof overviewResponseSchema>;
export type Anomaly = z.infer<typeof anomalySchema>;
