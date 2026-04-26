import { z } from 'zod';
import { cliHintsSchema } from './common.js';

export const dockerContainerSchema = z.object({
  id: z.string(),
  name: z.string(),
  image: z.string(),
  state: z.string(),
  statusText: z.string(),
  ports: z.array(z.string()),
  startedAt: z.string().nullable(),
  cli: cliHintsSchema,
});

export const dockerContainerDetailSchema = dockerContainerSchema.extend({
  restartPolicy: z.string().nullable(),
  inspectedName: z.string().optional(),
});

export const dockerContainersResponseSchema = z.array(dockerContainerSchema);

export type DockerContainerSummary = z.infer<typeof dockerContainerSchema>;
export type DockerContainerDetail = z.infer<typeof dockerContainerDetailSchema>;
