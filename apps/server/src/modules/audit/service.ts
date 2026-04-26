import { createAuditLog } from '../../repositories/auditRepository.js';

export function audit(input: {
  actor: string;
  targetType: string;
  targetName: string;
  action: string;
  commandPreview?: string | null;
  success: boolean;
  message: string;
}) {
  createAuditLog(input);
}
