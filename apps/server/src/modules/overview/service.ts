import { collectHostOverview } from '../../collectors/systemCollector.js';
import { detectAnomalies } from '../../collectors/anomalyDetector.js';
import { listShortcuts } from '../../repositories/settingsRepository.js';
import { getDockerOverview } from '../docker/service.js';
import { getServicesOverview } from '../services/service.js';

export async function getOverview() {
  const [host, docker, services] = await Promise.all([
    collectHostOverview(),
    getDockerOverview(),
    getServicesOverview(),
  ]);

  return {
    host,
    docker,
    services,
    anomalies: detectAnomalies({ host, docker, services }),
    shortcuts: listShortcuts(),
  };
}
