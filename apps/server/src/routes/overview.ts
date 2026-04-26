import type { FastifyPluginAsync } from 'fastify';
import { requireAuth } from '../middleware/auth.js';
import { getOverview } from '../modules/overview/service.js';

export const overviewRoutes: FastifyPluginAsync = async (app) => {
  app.get('/api/overview', { preHandler: [requireAuth] }, async () => await getOverview());
};
