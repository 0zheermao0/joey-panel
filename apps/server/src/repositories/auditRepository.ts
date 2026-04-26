import { randomUUID } from 'node:crypto';
import { db } from '../db/client.js';
import { nowIso } from '../utils/time.js';

const insertStmt = db.prepare(`
  INSERT INTO action_logs (
    id, actor, target_type, target_name, action, command_preview, success, message, created_at
  ) VALUES (
    @id, @actor, @targetType, @targetName, @action, @commandPreview, @success, @message, @createdAt
  )
`);

export function createAuditLog(input: {
  actor: string;
  targetType: string;
  targetName: string;
  action: string;
  commandPreview?: string | null;
  success: boolean;
  message: string;
}): void {
  insertStmt.run({
    id: randomUUID(),
    actor: input.actor,
    targetType: input.targetType,
    targetName: input.targetName,
    action: input.action,
    commandPreview: input.commandPreview ?? null,
    success: input.success ? 1 : 0,
    message: input.message,
    createdAt: nowIso(),
  });
}
