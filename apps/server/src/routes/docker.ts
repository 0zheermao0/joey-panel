import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { requireAuth, requireCsrf } from '../middleware/auth.js';
import { audit } from '../modules/audit/service.js';
import {
  getContainerDetail,
  getContainers,
  getLogs,
  performDockerAction,
} from '../modules/docker/service.js';

const tailQuerySchema = z.object({
  tail: z.coerce.number().int().min(1).max(200).optional(),
});

export const dockerRoutes: FastifyPluginAsync = async (app) => {
  app.get('/api/docker/containers', { preHandler: [requireAuth] }, async () => await getContainers());
  app.get('/api/docker/containers/:name', { preHandler: [requireAuth] }, async (request) => {
    const params = z.object({ name: z.string() }).parse(request.params);
    return await getContainerDetail(params.name);
  });
  app.get('/api/docker/containers/:name/logs', { preHandler: [requireAuth] }, async (request) => {
    const params = z.object({ name: z.string() }).parse(request.params);
    const query = tailQuerySchema.parse(request.query);
    return await getLogs(params.name, query.tail);
  });

  for (const action of ['start', 'stop', 'restart'] as const) {
    app.post(`/api/docker/containers/:name/actions/${action}`, { preHandler: [requireAuth, requireCsrf] }, async (request) => {
      const params = z.object({ name: z.string() }).parse(request.params);
      const actor = request.auth?.user.username ?? 'unknown';
      try {
        const result = await performDockerAction(action, params.name);
        audit({
          actor,
          targetType: 'docker_container',
          targetName: params.name,
          action,
          commandPreview: result.command,
          success: true,
          message: result.message,
        });
        return result;
      } catch (error) {
        audit({
          actor,
          targetType: 'docker_container',
          targetName: params.name,
          action,
          commandPreview: `docker ${action} ${params.name}`,
          success: false,
          message: error instanceof Error ? error.message : '容器操作失败',
        });
        throw error;
      }
    });
  }
};
