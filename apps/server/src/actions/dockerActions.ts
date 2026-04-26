import { validateContainerName } from '../utils/validation.js';
import { runCommand } from './commandRunner.js';

export async function dockerAction(action: 'start' | 'stop' | 'restart', name: string) {
  const safeName = validateContainerName(name);
  await runCommand('docker', [action, safeName]);
  return {
    ok: true,
    message: `container ${action}ed`,
    command: `docker ${action} ${safeName}`,
  };
}
