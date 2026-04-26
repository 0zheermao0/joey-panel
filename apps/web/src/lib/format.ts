export function formatPercent(value: number) {
  return `${value.toFixed(1)}%`;
}

export function formatUptime(seconds: number) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const parts = [] as string[];
  if (days) parts.push(`${days} 天`);
  if (hours) parts.push(`${hours} 小时`);
  parts.push(`${minutes} 分钟`);
  return parts.join(' ');
}

export function formatDateTime(value: string | null | undefined) {
  if (!value) return '-';
  return new Date(value).toLocaleString();
}
