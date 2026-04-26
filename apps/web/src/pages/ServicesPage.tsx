import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ActionResponse, LogsResponse, ServiceSummary } from '@joey-panel/shared';
import { useState } from 'react';
import { apiFetch } from '../api/client';
import { useAuth } from '../app/auth';
import { Badge } from '../components/common/Badge';
import { ErrorNotice } from '../components/common/ErrorNotice';
import { PageSection } from '../components/common/PageSection';
import { useToast } from '../hooks/useToast';
import { getUserFacingError } from '../lib/errors';

export function ServicesPage() {
  const { csrfToken } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<string | null>(null);

  const servicesQuery = useQuery({
    queryKey: ['services'],
    queryFn: () => apiFetch<ServiceSummary[]>('/api/services?scope=merged'),
    refetchInterval: 10_000,
  });

  const logsQuery = useQuery({
    queryKey: ['services', 'logs', selected],
    queryFn: () => apiFetch<LogsResponse>(`/api/services/${selected}/logs?tail=200`),
    enabled: Boolean(selected),
  });

  const restartMutation = useMutation({
    mutationFn: async (name: string) => apiFetch<ActionResponse>(`/api/services/${name}/actions/restart`, { method: 'POST' }, csrfToken),
    onSuccess: async (result) => {
      toast.push('success', result.message, '服务操作完成');
      await queryClient.invalidateQueries({ queryKey: ['services'] });
      if (selected) await queryClient.invalidateQueries({ queryKey: ['services', 'logs', selected] });
    },
    onError: (error) => {
      const resolved = getUserFacingError(error);
      toast.push('error', resolved.message, resolved.title);
    },
  });

  return (
    <div className="stack">
      <div className="page-hero glass-animate-in">
        <div className="page-kicker">systemd surface</div>
        <h1 className="page-title">Services</h1>
        <p className="muted">只展示 watched services 与当前 failed 服务。写操作保持克制：仅白名单服务允许 restart。</p>
      </div>

      <PageSection title="服务列表" description="把最该关注的服务对象收拢在一页，保持轻量而不是变成完整 systemd 控制台。" extra={<button className="button secondary" onClick={() => servicesQuery.refetch()}>刷新</button>}>
        {servicesQuery.isLoading && <div>加载中…</div>}
        {servicesQuery.error && <ErrorNotice error={servicesQuery.error} />}
        {servicesQuery.data && (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>名称</th>
                  <th>状态</th>
                  <th>范围</th>
                  <th>描述</th>
                  <th>CLI</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {servicesQuery.data.map((item) => (
                  <tr key={item.name}>
                    <td>
                      <button className="clickable-title" onClick={() => setSelected(item.name)}>{item.name}</button>
                    </td>
                    <td>
                      <Badge tone={item.activeState === 'active' ? 'success' : item.activeState === 'failed' ? 'danger' : 'warn'}>{item.activeState}</Badge>
                      <div className="muted" style={{ marginTop: 6 }}>{item.subState}</div>
                    </td>
                    <td>{item.scope.join(', ')}</td>
                    <td>{item.description}</td>
                    <td>
                      <div className="button-row">
                        <button className="button secondary" onClick={() => navigator.clipboard.writeText(item.cli.logs ?? '')}>复制 logs</button>
                        {item.cli.restart ? <button className="button secondary" onClick={() => navigator.clipboard.writeText(item.cli.restart ?? '')}>复制 restart</button> : null}
                      </div>
                    </td>
                    <td>
                      {item.canRestart ? (
                        <button
                          className="button primary"
                          onClick={() => confirmServiceRestart(item.name, item.cli.restart ?? '') && restartMutation.mutate(item.name)}
                        >
                          Restart
                        </button>
                      ) : (
                        <span className="muted">仅可读</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </PageSection>

      <PageSection title={selected ? `日志：${selected}` : '日志'} description={selected ? '保持最近 200 行，帮助你先做初筛，再决定是否切回 CLI 深挖。' : '点击服务名称查看最近 200 行日志。'} extra={selected ? <button className="button secondary" onClick={() => logsQuery.refetch()}>刷新日志</button> : undefined}>
        {!selected && <div className="empty-state">点击服务名称查看最近 200 行日志。</div>}
        {logsQuery.isLoading && selected && <div>日志加载中…</div>}
        {logsQuery.error && <ErrorNotice error={logsQuery.error} />}
        {logsQuery.data && <div className="pre">{logsQuery.data.lines.join('\n') || '暂无日志'}</div>}
      </PageSection>
    </div>
  );
}

function confirmServiceRestart(name: string, command: string) {
  return window.confirm(`确认重启服务？\n目标：${name}\n动作：restart\n命令：${command}`);
}
