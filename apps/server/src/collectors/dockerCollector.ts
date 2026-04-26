import type { DockerContainerDetail, DockerContainerSummary } from '@joey-panel/shared';
import { AppError } from '../utils/errors.js';
import { validateContainerName } from '../utils/validation.js';
import { runCommand } from '../actions/commandRunner.js';

interface DockerPsLine {
  ID: string;
  Image: string;
  Names: string;
  State: string;
  Status: string;
  Ports: string;
  RunningFor?: string;
}

async function runDocker(args: string[]) {
  return await runCommand('docker', args, { timeoutMs: 10_000 });
}

export async function getDockerAvailability() {
  try {
    await runDocker(['version', '--format', '{{.Server.Version}}']);
    return { available: true as const, message: 'ok' };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Docker daemon 不可达';
    return { available: false as const, message };
  }
}

function parsePorts(ports: string): string[] {
  if (!ports) return [];
  return ports.split(',').map((item) => item.trim()).filter(Boolean);
}

export async function listContainers(): Promise<DockerContainerSummary[]> {
  const result = await runDocker(['ps', '-a', '--format', '{{json .}}']);
  return result.stdout
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as DockerPsLine)
    .map((item) => ({
      id: item.ID,
      name: item.Names,
      image: item.Image,
      state: item.State,
      statusText: item.Status,
      ports: parsePorts(item.Ports),
      startedAt: null,
      cli: {
        logs: `docker logs --tail 200 ${item.Names}`,
        restart: `docker restart ${item.Names}`,
        start: `docker start ${item.Names}`,
        stop: `docker stop ${item.Names}`,
      },
    }));
}

export async function getContainer(name: string): Promise<DockerContainerDetail> {
  const safeName = validateContainerName(name);
  const result = await runDocker([
    'inspect',
    safeName,
    '--format',
    '{{json .Name}}|{{json .Config.Image}}|{{json .State.Status}}|{{json .State.StartedAt}}|{{json .HostConfig.RestartPolicy.Name}}|{{json .NetworkSettings.Ports}}',
  ]);

  const [rawName, rawImage, rawState, rawStartedAt, rawRestartPolicy, rawPorts] = result.stdout.split('|');
  const portsJson = rawPorts ? JSON.parse(rawPorts) : {};
  const ports = Object.entries(portsJson as Record<string, Array<{ HostPort?: string }> | null>).map(([containerPort, bindings]) => {
    if (!bindings || bindings.length === 0) return containerPort;
    return `${bindings[0]?.HostPort ?? '?'}:${containerPort}`;
  });

  const inspectedName = JSON.parse(rawName || JSON.stringify(`/${safeName}`));
  const state = JSON.parse(rawState || '"unknown"');

  return {
    id: safeName,
    name: typeof inspectedName === 'string' ? inspectedName.replace(/^\//, '') : safeName,
    inspectedName,
    image: JSON.parse(rawImage || '"unknown"'),
    state,
    statusText: state,
    ports,
    startedAt: JSON.parse(rawStartedAt || 'null'),
    restartPolicy: JSON.parse(rawRestartPolicy || 'null'),
    cli: {
      logs: `docker logs --tail 200 ${safeName}`,
      restart: `docker restart ${safeName}`,
      start: `docker start ${safeName}`,
      stop: `docker stop ${safeName}`,
    },
  };
}

export async function getContainerLogs(name: string, tail: number) {
  const safeName = validateContainerName(name);
  try {
    const result = await runDocker(['logs', '--tail', String(tail), safeName]);
    return result.stdout ? result.stdout.split('\n') : [];
  } catch (error) {
    if (error instanceof AppError && error.code === 'COMMAND_FAILED') {
      const fallback = await runDocker(['logs', '--tail', String(tail), safeName, '--timestamps']);
      return fallback.stdout ? fallback.stdout.split('\n') : [];
    }
    throw error;
  }
}

export async function getDockerSummary() {
  const availability = await getDockerAvailability();
  if (!availability.available) {
    return { available: false, total: 0, running: 0, exited: 0, message: availability.message };
  }
  const containers = await listContainers();
  const running = containers.filter((item) => item.state === 'running').length;
  const exited = containers.filter((item) => item.state === 'exited').length;
  return {
    available: true,
    total: containers.length,
    running,
    exited,
  };
}
