import { randomUUID } from 'node:crypto';
import { db } from '../db/client.js';
import type { ShortcutInput, Shortcut, WatchedService } from '@joey-panel/shared';
import { nowIso } from '../utils/time.js';

const listWatchedStmt = db.prepare(`
  SELECT id, service_name as serviceName, created_at as createdAt
  FROM watched_services
  ORDER BY service_name ASC
`);

const insertWatchedStmt = db.prepare(`
  INSERT INTO watched_services (id, service_name, created_at)
  VALUES (@id, @serviceName, @createdAt)
`);

const deleteWatchedStmt = db.prepare('DELETE FROM watched_services WHERE service_name = ?');

const listShortcutsStmt = db.prepare(`
  SELECT id, title, type, value, sort_order as sortOrder, created_at as createdAt, updated_at as updatedAt
  FROM shortcuts
  ORDER BY sort_order ASC, created_at ASC
`);

const insertShortcutStmt = db.prepare(`
  INSERT INTO shortcuts (id, title, type, value, sort_order, created_at, updated_at)
  VALUES (@id, @title, @type, @value, @sortOrder, @createdAt, @updatedAt)
`);

const updateShortcutStmt = db.prepare(`
  UPDATE shortcuts
  SET title = @title, type = @type, value = @value, sort_order = @sortOrder, updated_at = @updatedAt
  WHERE id = @id
`);

const deleteShortcutStmt = db.prepare('DELETE FROM shortcuts WHERE id = ?');

export function listWatchedServices(): WatchedService[] {
  return listWatchedStmt.all() as WatchedService[];
}

export function addWatchedService(serviceName: string): WatchedService {
  const record = {
    id: randomUUID(),
    serviceName,
    createdAt: nowIso(),
  };
  insertWatchedStmt.run(record);
  return record;
}

export function removeWatchedService(serviceName: string): void {
  deleteWatchedStmt.run(serviceName);
}

export function listShortcuts(): Shortcut[] {
  return listShortcutsStmt.all() as Shortcut[];
}

export function createShortcut(input: ShortcutInput): Shortcut {
  const now = nowIso();
  const record: Shortcut = {
    id: randomUUID(),
    title: input.title,
    type: input.type,
    value: input.value,
    sortOrder: input.sortOrder ?? 0,
    createdAt: now,
    updatedAt: now,
  };
  insertShortcutStmt.run(record);
  return record;
}

export function updateShortcut(id: string, input: ShortcutInput): Shortcut {
  const now = nowIso();
  updateShortcutStmt.run({
    id,
    title: input.title,
    type: input.type,
    value: input.value,
    sortOrder: input.sortOrder ?? 0,
    updatedAt: now,
  });
  const shortcut = listShortcuts().find((item) => item.id === id);
  if (!shortcut) {
    throw new Error('Shortcut not found after update');
  }
  return shortcut;
}

export function deleteShortcut(id: string): void {
  deleteShortcutStmt.run(id);
}
