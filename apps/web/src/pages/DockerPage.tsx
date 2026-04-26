import type { ActionResponse, DockerContainerDetail, DockerContainerSummary, LogsResponse } from '@joey-panel/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { useAuth } from '../app/auth';
import { Badge } from '../components/common/Badge';
import { ErrorNotice } from '../components/common/ErrorNotice';
import { PageSection } from '../components/common/PageSection';
import { useToast } from '../hooks/useToast';
import { getUserFacingError } from '../lib/errors';
import { formatDateTime } from '../lib/format';

export function DockerPage() {
  const { csrfToken } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const params = useParams();
  const routeSelected = params.name ?? null;
  const [selected, setSelected] = useState<string | null>(routeSelected);

  useEffect(() => {
    setSelected(routeSelected);
  }, [routeSelected]);

  const containersQuery = useQuery({
    queryKey: ['docker', 'containers'],
    queryFn: () => apiFetch<DockerContainerSummary[]>('/api/docker/containers'),
    refetchInterval: 10_000,
  });

  const detailQuery = useQuery({
    queryKey: ['docker', 'detail', selected],
    queryFn: () => apiFetch<DockerContainerDetail>(`/api/docker/containers/${selected}`),
    enabled: Boolean(selected),
  });

  const logsQuery = useQuery({
    queryKey: ['docker', 'logs', selected],
    queryFn: () => apiFetch<LogsResponse>(`/api/docker/containers/${selected}/logs?tail=200`),
    enabled: Boolean(selected),
  });

  const selectedSummary = useMemo(
    () => containersQuery.data?.find((item) => item.name === selected) ?? null,
    [containersQuery.data, selected],
  );

  const actionMutation = useMutation({
    mutationFn: async ({ name, action }: { name: string; action: 'start' | 'stop' | 'restart' }) =>
      apiFetch<ActionResponse>(`/api/docker/containers/${name}/actions/${action}`, { method: 'POST' }, csrfToken),
    onSuccess: async (result) => {
      toast.push('success', result.message, '容器操作完成');
      await queryClient.invalidateQueries({ queryKey: ['docker', 'containers'] });
      if (selected) {
        await queryClient.invalidateQueries({ queryKey: ['docker', 'detail', selected] });
        await queryClient.invalidateQueries({ queryKey: ['docker', 'logs', selected] });
      }
    },
    onError: (error) => {
      const resolved = getUserFacingError(error);
      toast.push('error', resolved.message, resolved.title);
    },
  });

  const openDetails = (name: string) => {
    setSelected(name);
    navigate(`/docker/${encodeURIComponent(name)}`);
  };

  const closeDetails = () => {
    setSelected(null);
    navigate('/docker');
  };

  return (
    <div className="stack">
      <div className="page-hero glass-animate-in">
        <div className="page-kicker">container control</div>
        <div className="page-hero-row">
          <div>
            <h1 className="page-title">Docker</h1>
            <p className="muted">把容器状态、最近日志与最少量可逆动作收进一个更接近 Apple 2026 的 glass surface 里。</p>
          </div>
          <div className="cluster">
            <Badge tone="info">受控动作：start / stop / restart</Badge>
            <Badge tone="info">详情页：只读优先</Badge>
          </div>
        </div>
      </div>

      <PageSection
        title="容器列表"
        description="点击名称进入容器详情页；详情页会展示关键信息、最近日志和可复制的 CLI 提示。"
        extra={<button className="button secondary" onClick={() => containersQuery.refetch()}>刷新</button>}
      >
        {containersQuery.isLoading && <div>加载中…</div>}
        {containersQuery.error && <ErrorNotice error={containersQuery.error} />}
        {containersQuery.data && (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>名称</th>
                  <th>镜像</th>
                  <th>状态</th>
                  <th>端口</th>
                  <th>启动时间</th>
                  <th>CLI</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {containersQuery.data.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <button className="clickable-title" onClick={() => openDetails(item.name)}>{item.name}</button>
                    </td>
                    <td>{item.image}</td>
                    <td>
                      <Badge tone={resolveContainerTone(item.state)}>{item.state}</Badge>
                      <div className="muted" style={{ marginTop: 6 }}>{item.statusText}</div>
                    </td>
                    <td>{item.ports.length ? item.ports.join(', ') : '-'}</td>
                    <td>{formatDateTime(item.startedAt)}</td>
                    <td>
                      <div className="button-row">
                        <button className="button secondary" onClick={() => navigator.clipboard.writeText(item.cli.logs ?? '')}>复制 logs</button>
                        <button className="button secondary" onClick={() => navigator.clipboard.writeText(item.cli.restart ?? '')}>复制 restart</button>
                      </div>
                    </td>
                    <td>
                      <div className="button-row">
                        <button className="button secondary" onClick={() => confirmDockerAction(item.name, 'start', item.cli.start ?? '') && actionMutation.mutate({ name: item.name, action: 'start' })}>Start</button>
                        <button className="button secondary" onClick={() => confirmDockerAction(item.name, 'stop', item.cli.stop ?? '') && actionMutation.mutate({ name: item.name, action: 'stop' })}>Stop</button>
                        <button className="button primary" onClick={() => confirmDockerAction(item.name, 'restart', item.cli.restart ?? '') && actionMutation.mutate({ name: item.name, action: 'restart' })}>Restart</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </PageSection>

      {selected ? (
        <div className="drawer-backdrop" onClick={closeDetails}>
          <aside className="drawer-panel stack" onClick={(event) => event.stopPropagation()}>
            <div className="drawer-head">
              <div>
                <div className="page-kicker">container details</div>
                <h2 className="page-title" style={{ fontSize: '32px' }}>{selected}</h2>
                <div className="drawer-subtitle">最小但有用：状态、镜像、端口、重启策略、最近日志，以及对应 CLI。</div>
                <div className="hero-chip-row">
                  <Badge tone={resolveContainerTone(detailQuery.data?.state ?? selectedSummary?.state)}>
                    {(detailQuery.data?.state ?? selectedSummary?.state ?? 'unknown').toString()}
                  </Badge>
                  {detailQuery.data?.restartPolicy ? <Badge tone="info">restart policy: {detailQuery.data.restartPolicy}</Badge> : null}
                </div>
              </div>
              <button className="button ghost" onClick={closeDetails}>关闭</button>
            </div>

            {detailQuery.isLoading && <div className="panel">详情加载中…</div>}
            {detailQuery.error && <ErrorNotice error={detailQuery.error} />}
            {detailQuery.data && (
              <>
                <PageSection title="容器概览" description="偏向 CLI-first 用户真正会关心的字段，不展示高噪音信息。">
                  <div className="kv-grid">
                    <div className="info-item">
                      <div className="info-label">名称</div>
                      <div className="info-value">{detailQuery.data.name}</div>
                    </div>
                    <div className="info-item">
                      <div className="info-label">inspect 原始名称</div>
                      <div className="info-value">{detailQuery.data.inspectedName ?? '-'}</div>
                    </div>
                    <div className="info-item">
                      <div className="info-label">镜像</div>
                      <div className="info-value">{detailQuery.data.image}</div>
                    </div>
                    <div className="info-item">
                      <div className="info-label">状态</div>
                      <div className="info-value">{detailQuery.data.state}</div>
                    </div>
                    <div className="info-item">
                      <div className="info-label">启动时间</div>
                      <div className="info-value">{formatDateTime(detailQuery.data.startedAt)}</div>
                    </div>
                    <div className="info-item">
                      <div className="info-label">重启策略</div>
                      <div className="info-value">{detailQuery.data.restartPolicy || '-'}</div>
                    </div>
                  </div>
                </PageSection>

                <PageSection title="端口映射" description="只显示最直接的映射摘要，避免把详情页做成完整 inspect 浏览器。">
                  {detailQuery.data.ports.length ? (
                    <div className="cluster">
                      {detailQuery.data.ports.map((port) => (
                        <Badge key={port} tone="info">{port}</Badge>
                      ))}
                    </div>
                  ) : (
                    <div className="empty-state">当前没有公开端口映射。</div>
                  )}
                </PageSection>

                <PageSection title="对应 CLI" description="所有写操作和排障路径都尽量显式，方便你随时切回终端。">
                  <div className="stack">
                    <div className="toolbar-spread">
                      <div>
                        <div className="info-label">logs</div>
                        <div className="info-value">{detailQuery.data.cli.logs ?? '-'}</div>
                      </div>
                      {detailQuery.data.cli.logs ? <button className="button secondary" onClick={() => navigator.clipboard.writeText(detailQuery.data.cli.logs ?? '')}>复制 logs</button> : null}
                    </div>
                    <div className="toolbar-spread">
                      <div>
                        <div className="info-label">restart</div>
                        <div className="info-value">{detailQuery.data.cli.restart ?? '-'}</div>
                      </div>
                      {detailQuery.data.cli.restart ? <button className="button secondary" onClick={() => navigator.clipboard.writeText(detailQuery.data.cli.restart ?? '')}>复制 restart</button> : null}
                    </div>
                    <div className="button-row">
                      <button className="button secondary" onClick={() => confirmDockerAction(detailQuery.data.name, 'start', detailQuery.data.cli.start ?? '') && actionMutation.mutate({ name: detailQuery.data.name, action: 'start' })}>Start</button>
                      <button className="button secondary" onClick={() => confirmDockerAction(detailQuery.data.name, 'stop', detailQuery.data.cli.stop ?? '') && actionMutation.mutate({ name: detailQuery.data.name, action: 'stop' })}>Stop</button>
                      <button className="button primary" onClick={() => confirmDockerAction(detailQuery.data.name, 'restart', detailQuery.data.cli.restart ?? '') && actionMutation.mutate({ name: detailQuery.data.name, action: 'restart' })}>Restart</button>
                    </div>
                  </div>
                </PageSection>
              </>
            )}

            <PageSection
              title={selected ? `最近日志 · ${selected}` : '最近日志'}
              description="只保留 tail 200；如果需要持续 follow 或更深排障，复制命令后回到 CLI。"
              extra={selected ? <button className="button secondary" onClick={() => logsQuery.refetch()}>刷新日志</button> : undefined}
            >
              {logsQuery.isLoading && <div>日志加载中…</div>}
              {logsQuery.error && <ErrorNotice error={logsQuery.error} />}
              {logsQuery.data && <div className="pre">{logsQuery.data.lines.join('\n') || '暂无日志'}</div>}
            </PageSection>
          </aside>
        </div>
      ) : null}
    </div>
  );
}

function resolveContainerTone(state?: string) {
  if (!state) return 'info';
  if (state === 'running') return 'success';
  if (state === 'exited' || state === 'dead') return 'danger';
  if (state === 'restarting' || state === 'paused') return 'warn';
  return 'info';
}

function confirmDockerAction(name: string, action: 'start' | 'stop' | 'restart', command: string) {
  return window.confirm(`确认执行容器操作？\n目标：${name}\n动作：${action}\n命令：${command}`);
}
