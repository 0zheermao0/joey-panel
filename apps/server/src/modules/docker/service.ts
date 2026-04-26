import { DEFAULT_LOG_TAIL, MAX_LOG_TAIL } from '@joey-panel/shared';
import { dockerAction } from '../../actions/dockerActions.js';
import {
  getContainer,
  getContainerLogs,
  getDockerAvailability,
  getDockerSummary,
  listContainers,
} from '../../collectors/dockerCollector.js';

export function getDockerCapabilities() {
  return getDockerAvailability();
}

export function getDockerOverview() {
  return getDockerSummary();
}

export function getContainers() {
  return listContainers();
}

export function getContainerDetail(name: string) {
  return getContainer(name);
}

export async function getLogs(name: string, tail = DEFAULT_LOG_TAIL) {
  const safeTail = Math.min(Math.max(1, tail), MAX_LOG_TAIL);
  return {
    name,
    tail: safeTail,
    lines: await getContainerLogs(name, safeTail),
  };
}

export async function performDockerAction(action: 'start' | 'stop' | 'restart', name: string) {
  return await dockerAction(action, name);
}
