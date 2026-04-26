import type { FastifyPluginAsync } from 'fastify';
import { requireAuth } from '../middleware/auth.js';
import { getDiagnostics } from '../modules/diagnostics/service.js';

export const diagnosticsRoutes: FastifyPluginAsync = async (app) => {
  app.get('/api/diagnostics', { preHandler: [requireAuth] }, async () => await getDiagnostics());
};
