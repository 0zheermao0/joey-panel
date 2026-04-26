import { z } from 'zod';
import { cliHintsSchema } from './common.js';

export const serviceSummarySchema = z.object({
  name: z.string(),
  scope: z.array(z.enum(['watched', 'failed'])),
  activeState: z.string(),
  subState: z.string(),
  description: z.string(),
  canRestart: z.boolean(),
  cli: cliHintsSchema,
});

export const servicesResponseSchema = z.array(serviceSummarySchema);

export type ServiceSummary = z.infer<typeof serviceSummarySchema>;
