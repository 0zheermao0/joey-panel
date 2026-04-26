import { validateServiceName } from '../utils/validation.js';
import { runCommand } from './commandRunner.js';

export async function restartService(name: string) {
  const safeName = validateServiceName(name);
  await runCommand('systemctl', ['restart', safeName]);
  return {
    ok: true,
    message: 'service restarted',
    command: `systemctl restart ${safeName}`,
  };
}
