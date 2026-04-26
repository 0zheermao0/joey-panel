import type { FastifyReply, FastifyRequest } from 'fastify';
import { SESSION_COOKIE_NAME } from '@joey-panel/shared';
import { env } from '../config/env.js';
import { getAdminUser } from '../repositories/userRepository.js';
import { getSession } from '../modules/auth/service.js';
import { AppError } from '../utils/errors.js';

export async function authenticate(request: FastifyRequest) {
  const token = request.cookies[SESSION_COOKIE_NAME];
  const session = getSession(token);
  if (!session) {
    throw new AppError(401, 'UNAUTHORIZED', '请先登录');
  }
  const user = getAdminUser();
  if (!user) {
    throw new AppError(401, 'UNAUTHORIZED', '管理员不存在');
  }
  request.auth = {
    user: { username: user.username, id: user.id },
    csrfToken: session.csrfToken,
    sessionId: session.id,
    tokenHash: session.tokenHash,
  };
}

export async function requireAuth(request: FastifyRequest, _reply: FastifyReply) {
  await authenticate(request);
}

export async function requireCsrf(request: FastifyRequest) {
  const method = request.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return;
  }

  const origin = request.headers.origin;
  const host = request.headers.host;
  if (origin) {
    try {
      const originHost = new URL(origin).host;
      const allowedHosts = new Set<string>([new URL(env.appOrigin).host]);
      if (host) {
        allowedHosts.add(host);
      }
      if (!allowedHosts.has(originHost)) {
        throw new AppError(403, 'BAD_ORIGIN', '请求来源不合法');
      }
    } catch {
      throw new AppError(403, 'BAD_ORIGIN', '请求来源不合法');
    }
  }

  const csrf = request.headers['x-csrf-token'];
  if (!request.auth?.csrfToken || csrf !== request.auth.csrfToken) {
    throw new AppError(403, 'CSRF_INVALID', 'CSRF 校验失败');
  }
}
