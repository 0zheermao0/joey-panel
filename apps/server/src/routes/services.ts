import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { requireAuth, requireCsrf } from '../middleware/auth.js';
import { audit } from '../modules/audit/service.js';
import { getServiceLogsByName, getServices, restartWatchedService } from '../modules/services/service.js';

const servicesQuerySchema = z.object({
  scope: z.enum(['watched', 'failed', 'merged']).optional(),
});

const tailQuerySchema = z.object({
  tail: z.coerce.number().int().min(1).max(200).optional(),
});

export const servicesRoutes: FastifyPluginAsync = async (app) => {
  app.get('/api/services', { preHandler: [requireAuth] }, async (request) => {
    const query = servicesQuerySchema.parse(request.query);
    return await getServices(query.scope ?? 'merged');
  });

  app.get('/api/services/:name/logs', { preHandler: [requireAuth] }, async (request) => {
    const params = z.object({ name: z.string() }).parse(request.params);
    const query = tailQuerySchema.parse(request.query);
    return await getServiceLogsByName(params.name, query.tail);
  });

  app.post('/api/services/:name/actions/restart', { preHandler: [requireAuth, requireCsrf] }, async (request) => {
    const params = z.object({ name: z.string() }).parse(request.params);
    const actor = request.auth?.user.username ?? 'unknown';
    try {
      const result = await restartWatchedService(params.name);
      audit({
        actor,
        targetType: 'system_service',
        targetName: params.name,
        action: 'restart',
        commandPreview: result.command,
        success: true,
        message: result.message,
      });
      return result;
    } catch (error) {
      audit({
        actor,
        targetType: 'system_service',
        targetName: params.name,
        action: 'restart',
        commandPreview: `systemctl restart ${params.name}`,
        success: false,
        message: error instanceof Error ? error.message : '服务重启失败',
      });
      throw error;
    }
  });
};
