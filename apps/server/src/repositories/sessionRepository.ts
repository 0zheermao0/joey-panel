import { randomUUID } from 'node:crypto';
import { db } from '../db/client.js';
import { addDaysIso, nowIso } from '../utils/time.js';

export interface SessionRecord {
  id: string;
  userId: string;
  tokenHash: string;
  csrfToken: string;
  expiresAt: string;
  createdAt: string;
  lastSeenAt: string;
  ip: string | null;
  userAgent: string | null;
}

const insertStmt = db.prepare(`
  INSERT INTO sessions (id, user_id, token_hash, csrf_token, expires_at, created_at, last_seen_at, ip, user_agent)
  VALUES (@id, @userId, @tokenHash, @csrfToken, @expiresAt, @createdAt, @lastSeenAt, @ip, @userAgent)
`);

const selectByTokenStmt = db.prepare(`
  SELECT id, user_id as userId, token_hash as tokenHash, csrf_token as csrfToken, expires_at as expiresAt,
         created_at as createdAt, last_seen_at as lastSeenAt, ip, user_agent as userAgent
  FROM sessions
  WHERE token_hash = ?
`);

const deleteByTokenStmt = db.prepare('DELETE FROM sessions WHERE token_hash = ?');
const deleteExpiredStmt = db.prepare('DELETE FROM sessions WHERE expires_at <= ?');
const updateSeenStmt = db.prepare('UPDATE sessions SET last_seen_at = ? WHERE id = ?');

export function cleanupExpiredSessions(): void {
  deleteExpiredStmt.run(nowIso());
}

export function createSession(input: {
  userId: string;
  tokenHash: string;
  csrfToken: string;
  ttlDays: number;
  ip?: string | null;
  userAgent?: string | null;
}): SessionRecord {
  const now = nowIso();
  const record: SessionRecord = {
    id: randomUUID(),
    userId: input.userId,
    tokenHash: input.tokenHash,
    csrfToken: input.csrfToken,
    expiresAt: addDaysIso(input.ttlDays),
    createdAt: now,
    lastSeenAt: now,
    ip: input.ip ?? null,
    userAgent: input.userAgent ?? null,
  };
  insertStmt.run(record);
  return record;
}

export function getSessionByTokenHash(tokenHash: string): SessionRecord | undefined {
  return selectByTokenStmt.get(tokenHash) as SessionRecord | undefined;
}

export function deleteSessionByTokenHash(tokenHash: string): void {
  deleteByTokenStmt.run(tokenHash);
}

export function touchSession(id: string): void {
  updateSeenStmt.run(nowIso(), id);
}
