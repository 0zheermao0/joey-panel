import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { env } from '../config/env.js';
import { migrations } from './schema.js';

fs.mkdirSync(env.dataDir, { recursive: true });
const dbPath = path.join(env.dataDir, 'joey-panel.db');

export const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function runMigrations(): void {
  const transaction = db.transaction(() => {
    for (const sql of migrations) {
      db.exec(sql);
    }
  });
  transaction();
}

runMigrations();
