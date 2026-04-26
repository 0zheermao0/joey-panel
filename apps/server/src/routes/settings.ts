import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { requireAuth, requireCsrf } from '../middleware/auth.js';
import {
  createShortcutItem,
  createWatchedService,
  deleteShortcutItem,
  getCapabilities,
  getShortcuts,
  getWatchedServices,
  removeWatchedServiceByName,
  updateShortcutItem,
} from '../modules/settings/service.js';

export const settingsRoutes: FastifyPluginAsync = async (app) => {
  app.get('/api/settings/watched-services', { preHandler: [requireAuth] }, async () => getWatchedServices());
  app.post('/api/settings/watched-services', { preHandler: [requireAuth, requireCsrf] }, async (request) => {
    return createWatchedService(request.body);
  });
  app.delete('/api/settings/watched-services/:name', { preHandler: [requireAuth, requireCsrf] }, async (request) => {
    const params = z.object({ name: z.string() }).parse(request.params);
    removeWatchedServiceByName(params.name);
    return { ok: true };
  });

  app.get('/api/settings/shortcuts', { preHandler: [requireAuth] }, async () => getShortcuts());
  app.post('/api/settings/shortcuts', { preHandler: [requireAuth, requireCsrf] }, async (request) => {
    return createShortcutItem(request.body);
  });
  app.put('/api/settings/shortcuts/:id', { preHandler: [requireAuth, requireCsrf] }, async (request) => {
    const params = z.object({ id: z.string() }).parse(request.params);
    return updateShortcutItem(params.id, request.body);
  });
  app.delete('/api/settings/shortcuts/:id', { preHandler: [requireAuth, requireCsrf] }, async (request) => {
    const params = z.object({ id: z.string() }).parse(request.params);
    deleteShortcutItem(params.id);
    return { ok: true };
  });

  app.get('/api/settings/runtime-capabilities', { preHandler: [requireAuth] }, async () => await getCapabilities());
};
