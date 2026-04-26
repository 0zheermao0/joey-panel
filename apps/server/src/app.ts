import Fastify from 'fastify';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import { env } from './config/env.js';
import { runMigrations } from './db/client.js';
import { registerErrorHandler } from './middleware/errorHandler.js';
import { authRoutes } from './routes/auth.js';
import { diagnosticsRoutes } from './routes/diagnostics.js';
import { dockerRoutes } from './routes/docker.js';
import { healthRoutes } from './routes/health.js';
import { overviewRoutes } from './routes/overview.js';
import { servicesRoutes } from './routes/services.js';
import { settingsRoutes } from './routes/settings.js';

export async function buildApp() {
  runMigrations();

  const app = Fastify({
    logger: {
    },
  });

  await app.register(cookie);
  await app.register(cors, {
    origin: env.appOrigin,
    credentials: true,
  });


  registerErrorHandler(app);

  await app.register(healthRoutes);
  await app.register(authRoutes);
  await app.register(overviewRoutes);
  await app.register(dockerRoutes);
  await app.register(servicesRoutes);
  await app.register(settingsRoutes);
  await app.register(diagnosticsRoutes);

  return app;
}
