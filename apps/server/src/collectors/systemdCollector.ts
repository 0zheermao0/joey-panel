import type { RuntimeCapabilities, ServiceSummary } from '@joey-panel/shared';
import { runCommand } from '../actions/commandRunner.js';
import { validateServiceName } from '../utils/validation.js';

async function runSystemctl(args: string[]) {
  return await runCommand('systemctl', args, { timeoutMs: 10_000 });
}

async function runJournalctl(args: string[]) {
  return await runCommand('journalctl', args, { timeoutMs: 10_000 });
}

async function getServiceSummary(name: string, scopes: Array<'watched' | 'failed'>, canRestart: boolean): Promise<ServiceSummary> {
  const safeName = validateServiceName(name);
  const result = await runSystemctl([
    'show',
    safeName,
    '--property=Id,Description,ActiveState,SubState',
    '--no-pager',
  ]);

  const values = Object.fromEntries(
    result.stdout
      .split('\n')
      .map((line) => line.split('='))
      .filter((parts) => parts.length === 2),
  );

  return {
    name: values.Id || safeName,
    scope: scopes,
    activeState: values.ActiveState || 'unknown',
    subState: values.SubState || 'unknown',
    description: values.Description || safeName,
    canRestart,
    cli: {
      logs: `journalctl -u ${safeName} -n 200 --no-pager`,
      restart: canRestart ? `systemctl restart ${safeName}` : undefined,
    },
  };
}

export async function getRuntimeCapabilities(): Promise<RuntimeCapabilities> {
  const check = async (cmd: 'docker' | 'systemctl' | 'journalctl', args: string[], fallback: string) => {
    try {
      await runCommand(cmd, args, { timeoutMs: 5_000 });
      return { available: true, message: 'ok' };
    } catch (error) {
      return { available: false, message: error instanceof Error ? error.message : fallback };
    }
  };

  return {
    docker: await check('docker', ['version', '--format', '{{.Server.Version}}'], 'Docker 不可用'),
    systemd: await check('systemctl', ['list-units', '--type=service', '--no-pager', '--no-legend'], 'systemd 不可用'),
    journal: await check('journalctl', ['-n', '1', '--no-pager'], 'journalctl 不可用'),
  };
}

export async function listFailedServices(): Promise<ServiceSummary[]> {
  const result = await runSystemctl(['list-units', '--type=service', '--state=failed', '--no-pager', '--no-legend']);
  const names = result.stdout
    .split('\n')
    .map((line) => line.trim().split(/\s+/)[0])
    .filter((value): value is string => Boolean(value && value.endsWith('.service')));

  return await Promise.all(names.map((name) => getServiceSummary(name, ['failed'], false)));
}

export async function listWatchedServices(names: string[]): Promise<ServiceSummary[]> {
  const validNames = names.map((name) => validateServiceName(name));
  return await Promise.all(validNames.map((name) => getServiceSummary(name, ['watched'], true)));
}

export async function getServiceLogs(name: string, tail: number): Promise<string[]> {
  const safeName = validateServiceName(name);
  const result = await runJournalctl(['-u', safeName, '-n', String(tail), '--no-pager']);
  return result.stdout ? result.stdout.split('\n') : [];
}

export async function getServicesSummary(watchedNames: string[]) {
  try {
    const [watched, failed] = await Promise.all([listWatchedServices(watchedNames), listFailedServices()]);
    return {
      available: true,
      watched: watched.length,
      failed: failed.length,
    };
  } catch (error) {
    return {
      available: false,
      watched: 0,
      failed: 0,
      message: error instanceof Error ? error.message : 'systemd 不可用',
    };
  }
}
