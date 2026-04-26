import type { FastifyPluginAsync } from 'fastify';
import { loginRequestSchema, meResponseSchema, passwordChangeRequestSchema, SESSION_COOKIE_NAME } from '@joey-panel/shared';
import { env } from '../config/env.js';
import { getAuthState, getSession, login, logout, changePassword, setupAdmin } from '../modules/auth/service.js';
import { requireAuth, requireCsrf } from '../middleware/auth.js';

export const authRoutes: FastifyPluginAsync = async (app) => {
  app.get('/api/auth/me', async (request) => {
    const token = request.cookies[SESSION_COOKIE_NAME];
    const session = token ? getSession(token) : null;
    const state = getAuthState();
    const response = {
      authenticated: Boolean(session),
      user: session ? { username: 'admin' } : null,
      csrfToken: session?.csrfToken ?? null,
      needsSetup: !state.hasAdmin,
    };
    return meResponseSchema.parse(response);
  });

  app.post('/api/auth/setup', async (request) => {
    const body = loginRequestSchema.parse(request.body);
    const user = await setupAdmin(body.password);
    return { ok: true, user };
  });

  app.post('/api/auth/login', async (request, reply) => {
    const body = loginRequestSchema.parse(request.body);
    const result = await login(body.password, request);
    reply.setCookie(SESSION_COOKIE_NAME, result.token, {
      path: '/',
      httpOnly: true,
      sameSite: 'strict',
      secure: env.cookieSecure,
      expires: new Date(Date.now() + env.sessionTtlDays * 24 * 60 * 60 * 1000),
    });
    return { ok: true, user: result.user, csrfToken: result.csrfToken };
  });

  app.post('/api/auth/logout', { preHandler: [requireAuth, requireCsrf] }, async (request, reply) => {
    logout(request.cookies[SESSION_COOKIE_NAME]);
    reply.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
    return { ok: true };
  });

  app.post('/api/auth/password', { preHandler: [requireAuth, requireCsrf] }, async (request) => {
    const body = passwordChangeRequestSchema.parse(request.body);
    await changePassword(body.currentPassword, body.newPassword);
    return { ok: true, message: '密码已更新' };
  });
};
