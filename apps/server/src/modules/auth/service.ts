import argon2 from 'argon2';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/errors.js';
import { randomToken, sha256 } from '../../utils/hash.js';
import { audit } from '../audit/service.js';
import {
  cleanupExpiredSessions,
  createSession,
  deleteSessionByTokenHash,
  getSessionByTokenHash,
  touchSession,
} from '../../repositories/sessionRepository.js';
import { getAdminUser, hasAdminUser, upsertAdminPassword } from '../../repositories/userRepository.js';
import type { FastifyRequest } from 'fastify';

const loginAttempts = new Map<string, number[]>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;

function pruneAttempts(ip: string) {
  const now = Date.now();
  const entries = (loginAttempts.get(ip) ?? []).filter((timestamp) => now - timestamp < WINDOW_MS);
  loginAttempts.set(ip, entries);
  return entries;
}

function getClientIp(request: FastifyRequest) {
  return request.ip || 'unknown';
}

function registerAttempt(ip: string) {
  const entries = pruneAttempts(ip);
  entries.push(Date.now());
  loginAttempts.set(ip, entries);
}

function clearAttempts(ip: string) {
  loginAttempts.delete(ip);
}

export async function ensureAdminFromEnv(): Promise<void> {
  if (!hasAdminUser() && env.adminPassword) {
    const hash = await argon2.hash(env.adminPassword);
    upsertAdminPassword(hash);
  }
}

export function getAuthState() {
  return {
    hasAdmin: hasAdminUser(),
  };
}

export async function setupAdmin(password: string) {
  if (hasAdminUser()) {
    throw new AppError(400, 'ADMIN_EXISTS', '管理员已初始化');
  }
  const hash = await argon2.hash(password);
  upsertAdminPassword(hash);
  return { username: 'admin' };
}

export async function login(password: string, request: FastifyRequest) {
  const ip = getClientIp(request);
  const attempts = pruneAttempts(ip);
  if (attempts.length >= MAX_ATTEMPTS) {
    audit({
      actor: ip,
      targetType: 'auth',
      targetName: 'admin',
      action: 'login_blocked',
      success: false,
      message: '登录失败次数过多，请稍后重试',
    });
    throw new AppError(429, 'RATE_LIMITED', '登录失败次数过多，请 10 分钟后再试');
  }

  const user = getAdminUser();
  if (!user) {
    throw new AppError(400, 'ADMIN_NOT_SETUP', '管理员尚未初始化，请先完成初始化');
  }

  const valid = await argon2.verify(user.passwordHash, password);
  if (!valid) {
    registerAttempt(ip);
    audit({
      actor: ip,
      targetType: 'auth',
      targetName: 'admin',
      action: 'login_failed',
      success: false,
      message: '密码错误',
    });
    throw new AppError(401, 'INVALID_CREDENTIALS', '密码错误');
  }

  clearAttempts(ip);
  cleanupExpiredSessions();
  const token = randomToken(24);
  const csrfToken = randomToken(18);
  createSession({
    userId: user.id,
    tokenHash: sha256(token),
    csrfToken,
    ttlDays: env.sessionTtlDays,
    ip,
    userAgent: request.headers['user-agent'] ?? null,
  });
  audit({
    actor: ip,
    targetType: 'auth',
    targetName: 'admin',
    action: 'login_success',
    success: true,
    message: '登录成功',
  });
  return { token, csrfToken, user: { username: user.username } };
}

export function getSession(token: string | undefined) {
  if (!token) return null;
  cleanupExpiredSessions();
  const session = getSessionByTokenHash(sha256(token));
  if (!session) return null;
  if (new Date(session.expiresAt).getTime() <= Date.now()) {
    deleteSessionByTokenHash(session.tokenHash);
    return null;
  }
  touchSession(session.id);
  return session;
}

export function logout(token: string | undefined) {
  if (!token) return;
  deleteSessionByTokenHash(sha256(token));
}

export async function changePassword(currentPassword: string, newPassword: string) {
  const user = getAdminUser();
  if (!user) {
    throw new AppError(400, 'ADMIN_NOT_SETUP', '管理员尚未初始化');
  }
  const valid = await argon2.verify(user.passwordHash, currentPassword);
  if (!valid) {
    throw new AppError(401, 'INVALID_CREDENTIALS', '当前密码错误');
  }
  const hash = await argon2.hash(newPassword);
  upsertAdminPassword(hash);
}
