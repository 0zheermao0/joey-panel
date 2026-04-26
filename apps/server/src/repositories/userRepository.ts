import { randomUUID } from 'node:crypto';
import { db } from '../db/client.js';
import { nowIso } from '../utils/time.js';

export interface UserRecord {
  id: string;
  username: string;
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
}

const selectUser = db.prepare(`
  SELECT id, username, password_hash as passwordHash, created_at as createdAt, updated_at as updatedAt
  FROM users
  WHERE username = ?
`);

const insertUserStmt = db.prepare(`
  INSERT INTO users (id, username, password_hash, created_at, updated_at)
  VALUES (@id, @username, @passwordHash, @createdAt, @updatedAt)
`);

const updatePasswordStmt = db.prepare(`
  UPDATE users
  SET password_hash = @passwordHash, updated_at = @updatedAt
  WHERE username = @username
`);

export function getAdminUser(): UserRecord | undefined {
  return selectUser.get('admin') as UserRecord | undefined;
}

export function hasAdminUser(): boolean {
  return Boolean(getAdminUser());
}

export function createAdminUser(passwordHash: string): UserRecord {
  const now = nowIso();
  const record: UserRecord = {
    id: randomUUID(),
    username: 'admin',
    passwordHash,
    createdAt: now,
    updatedAt: now,
  };
  insertUserStmt.run(record);
  return record;
}

export function upsertAdminPassword(passwordHash: string): UserRecord {
  const existing = getAdminUser();
  if (!existing) {
    return createAdminUser(passwordHash);
  }
  updatePasswordStmt.run({ username: 'admin', passwordHash, updatedAt: nowIso() });
  return getAdminUser() as UserRecord;
}
