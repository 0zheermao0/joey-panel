import { DEFAULT_LOG_TAIL, MAX_LOG_TAIL } from '@joey-panel/shared';
import { restartService } from '../../actions/serviceActions.js';
import { getServiceLogs, getServicesSummary, listFailedServices, listWatchedServices } from '../../collectors/systemdCollector.js';
import { listWatchedServices as readWatchedServices } from '../../repositories/settingsRepository.js';
import { AppError } from '../../utils/errors.js';
import { validateServiceName } from '../../utils/validation.js';

export async function getServices(scope: 'watched' | 'failed' | 'merged' = 'merged') {
  const watchedNames = readWatchedServices().map((item) => item.serviceName);
  const [watched, failed] = await Promise.all([
    watchedNames.length ? listWatchedServices(watchedNames) : Promise.resolve([]),
    listFailedServices(),
  ]);

  if (scope === 'watched') return watched;
  if (scope === 'failed') return failed;

  const map = new Map<string, Awaited<typeof watched>[number]>();
  for (const item of watched) {
    map.set(item.name, item);
  }
  for (const item of failed) {
    const existing = map.get(item.name);
    if (existing) {
      map.set(item.name, { ...existing, scope: Array.from(new Set([...existing.scope, 'failed'])) });
    } else {
      map.set(item.name, item);
    }
  }

  return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
}

export async function getServiceLogsByName(name: string, tail = DEFAULT_LOG_TAIL) {
  const safeName = validateServiceName(name);
  const safeTail = Math.min(Math.max(1, tail), MAX_LOG_TAIL);
  return {
    name: safeName,
    tail: safeTail,
    lines: await getServiceLogs(safeName, safeTail),
  };
}

export async function getServicesOverview() {
  const watchedNames = readWatchedServices().map((item) => item.serviceName);
  return await getServicesSummary(watchedNames);
}

export async function restartWatchedService(name: string) {
  const safeName = validateServiceName(name);
  const isWatched = readWatchedServices().some((item) => item.serviceName === safeName);
  if (!isWatched) {
    throw new AppError(403, 'SERVICE_NOT_WATCHED', '服务不在白名单中，不能直接重启');
  }
  return await restartService(safeName);
}
