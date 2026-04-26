import type { Anomaly, OverviewResponse } from '@joey-panel/shared';

export function detectAnomalies(input: Pick<OverviewResponse, 'host' | 'docker' | 'services'>): Anomaly[] {
  const anomalies: Anomaly[] = [];
  const { host, docker, services } = input;

  if (host.diskRootPercent >= 90) {
    anomalies.push({ level: 'critical', code: 'DISK_CRITICAL', message: `根分区使用率 ${host.diskRootPercent}%` });
  } else if (host.diskRootPercent >= 85) {
    anomalies.push({ level: 'warn', code: 'DISK_HIGH', message: `根分区使用率 ${host.diskRootPercent}%` });
  }

  if (host.memoryPercent >= 95) {
    anomalies.push({ level: 'critical', code: 'MEMORY_CRITICAL', message: `内存使用率 ${host.memoryPercent}%` });
  } else if (host.memoryPercent >= 90) {
    anomalies.push({ level: 'warn', code: 'MEMORY_HIGH', message: `内存使用率 ${host.memoryPercent}%` });
  }

  if (docker.available && docker.exited > 0) {
    anomalies.push({ level: 'warn', code: 'DOCKER_EXITED', message: `有 ${docker.exited} 个容器处于 exited 状态` });
  }

  if (services.available && services.failed > 0) {
    anomalies.push({ level: 'warn', code: 'SERVICE_FAILED', message: `有 ${services.failed} 个 systemd 服务失败` });
  }

  if (host.loadAvg[0] > host.cpuCores) {
    anomalies.push({ level: 'warn', code: 'LOAD_HIGH', message: `1 分钟负载 ${host.loadAvg[0]} 高于 CPU 核数 ${host.cpuCores}` });
  }

  return anomalies;
}
