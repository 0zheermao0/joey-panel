import fs from 'node:fs/promises';
import os from 'node:os';
import { runCommand } from '../actions/commandRunner.js';

interface CpuSnapshot {
  idle: number;
  total: number;
}

async function readText(path: string): Promise<string> {
  return await fs.readFile(path, 'utf8');
}

function isLinux() {
  return process.platform === 'linux';
}

async function readCpuSnapshot(): Promise<CpuSnapshot> {
  const stat = await readText('/proc/stat');
  const firstLine = stat.split('\n')[0] ?? '';
  const values = firstLine
    .trim()
    .split(/\s+/)
    .slice(1)
    .map((value) => Number(value));
  const idle = (values[3] ?? 0) + (values[4] ?? 0);
  const total = values.reduce((sum, item) => sum + item, 0);
  return { idle, total };
}

async function sampleCpuPercent(): Promise<number> {
  if (!isLinux()) {
    const [firstIdle, firstTotal] = os.cpus().reduce(
      ([idle, total], cpu) => [idle + cpu.times.idle, total + Object.values(cpu.times).reduce((sum, value) => sum + value, 0)],
      [0, 0],
    );
    await new Promise((resolve) => setTimeout(resolve, 200));
    const [secondIdle, secondTotal] = os.cpus().reduce(
      ([idle, total], cpu) => [idle + cpu.times.idle, total + Object.values(cpu.times).reduce((sum, value) => sum + value, 0)],
      [0, 0],
    );
    const totalDiff = secondTotal - firstTotal;
    const idleDiff = secondIdle - firstIdle;
    if (totalDiff <= 0) return 0;
    return Number((((totalDiff - idleDiff) / totalDiff) * 100).toFixed(1));
  }

  const first = await readCpuSnapshot();
  await new Promise((resolve) => setTimeout(resolve, 200));
  const second = await readCpuSnapshot();
  const totalDiff = second.total - first.total;
  const idleDiff = second.idle - first.idle;
  if (totalDiff <= 0) return 0;
  return Number((((totalDiff - idleDiff) / totalDiff) * 100).toFixed(1));
}

async function readOsLabel(): Promise<string> {
  try {
    const content = await readText('/etc/os-release');
    const pretty = content
      .split('\n')
      .find((line) => line.startsWith('PRETTY_NAME='))
      ?.split('=')[1]
      ?.replace(/^"|"$/g, '');
    return pretty || os.type();
  } catch {
    return os.type();
  }
}

async function readUptimeSec(): Promise<number> {
  if (!isLinux()) {
    return Math.floor(os.uptime());
  }
  const content = await readText('/proc/uptime');
  return Math.floor(Number(content.split(' ')[0] ?? 0));
}

async function readLoadAvg(): Promise<[number, number, number]> {
  if (!isLinux()) {
    const values = os.loadavg();
    return [values[0] ?? 0, values[1] ?? 0, values[2] ?? 0];
  }
  const content = await readText('/proc/loadavg');
  const parts = content.trim().split(/\s+/).slice(0, 3).map(Number);
  return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];
}

async function readMemoryPercent(): Promise<number> {
  if (!isLinux()) {
    const total = os.totalmem();
    const free = os.freemem();
    if (!total) return 0;
    return Number((((total - free) / total) * 100).toFixed(1));
  }

  const content = await readText('/proc/meminfo');
  const map = new Map<string, number>();
  for (const line of content.split('\n')) {
    const match = line.match(/^(\w+):\s+(\d+)/);
    if (match?.[1] && match?.[2]) {
      map.set(match[1], Number(match[2]));
    }
  }
  const total = map.get('MemTotal') ?? 0;
  const available = map.get('MemAvailable') ?? 0;
  if (!total) return 0;
  return Number((((total - available) / total) * 100).toFixed(1));
}

async function readDiskRootPercent(): Promise<number> {
  const target = isLinux() ? '/' : process.cwd();
  const result = await runCommand('df', ['-kP', target]);
  const line = result.stdout.split('\n')[1] ?? '';
  const parts = line.trim().split(/\s+/);
  const usePercent = parts[4] ?? '0%';
  return Number(usePercent.replace('%', '')) || 0;
}

export async function collectHostOverview() {
  const [hostname, osLabel, uptimeSec, loadAvg, memoryPercent, diskRootPercent, cpuPercent] = await Promise.all([
    Promise.resolve(os.hostname()),
    readOsLabel(),
    readUptimeSec(),
    readLoadAvg(),
    readMemoryPercent(),
    readDiskRootPercent(),
    sampleCpuPercent(),
  ]);

  return {
    hostname,
    os: osLabel,
    uptimeSec,
    currentTime: new Date().toISOString(),
    loadAvg,
    cpuPercent,
    memoryPercent,
    diskRootPercent,
    cpuCores: os.cpus().length || 1,
  };
}
