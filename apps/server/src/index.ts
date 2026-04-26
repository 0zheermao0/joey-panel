import { env } from './config/env.js';
import { buildApp } from './app.js';
import { ensureAdminFromEnv } from './modules/auth/service.js';

async function start() {
  await ensureAdminFromEnv();
  const app = await buildApp();
  await app.listen({ host: env.host, port: env.port });
  app.log.info(`server listening on http://${env.host}:${env.port}`);
}

start().catch((error) => {
  console.error(error);
  process.exit(1);
});
