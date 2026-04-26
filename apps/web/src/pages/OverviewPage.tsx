import { useQuery } from '@tanstack/react-query';
import type { OverviewResponse } from '@joey-panel/shared';
import { apiFetch } from '../api/client';
import { Badge } from '../components/common/Badge';
import { ErrorNotice } from '../components/common/ErrorNotice';
import { PageSection } from '../components/common/PageSection';
import { formatDateTime, formatPercent, formatUptime } from '../lib/format';

export function OverviewPage() {
  const query = useQuery({
    queryKey: ['overview'],
    queryFn: () => apiFetch<OverviewResponse>('/api/overview'),
    refetchInterval: 10_000,
  });

  const data = query.data;

  return (
    <div className="stack">
      <div className="page-hero glass-animate-in">
        <div className="page-kicker">Live host snapshot</div>
        <div className="page-hero-row">
          <div>
            <h1 className="page-title">Overview</h1>
            <p className="muted">像 Apple 2026 风格的状态视图：尽量少噪音，只留下关键判断信息。</p>
          </div>
          <div className="cluster">
            <Badge tone={data?.docker.available ? 'success' : 'danger'}>Docker {data?.docker.available ? 'online' : 'offline'}</Badge>
            <Badge tone={data?.services.available ? 'success' : 'warn'}>Services {data?.services.available ? 'ready' : 'degraded'}</Badge>
          </div>
        </div>
      </div>

      {query.isLoading && <div className="panel">加载中…</div>}
      {query.error && <ErrorNotice error={query.error} />}

      {data && (
        <>
          <div className="card-grid">
            <div className="card metric-card glass-animate-in">
              <div>
                <div className="metric-label">CPU</div>
                <div className="metric-value">{formatPercent(data.host.cpuPercent)}</div>
              </div>
              <div className="metric-subtle">当前负载 {data.host.loadAvg[0].toFixed(2)}</div>
            </div>
            <div className="card metric-card glass-animate-in">
              <div>
                <div className="metric-label">Memory</div>
                <div className="metric-value">{formatPercent(data.host.memoryPercent)}</div>
              </div>
              <div className="metric-subtle">持续关注内存压力</div>
            </div>
            <div className="card metric-card glass-animate-in">
              <div>
                <div className="metric-label">Disk</div>
                <div className="metric-value">{formatPercent(data.host.diskRootPercent)}</div>
              </div>
              <div className="metric-subtle">根分区占用</div>
            </div>
            <div className="card metric-card glass-animate-in">
              <div>
                <div className="metric-label">Docker</div>
                <div className="metric-value">{data.docker.running}/{data.docker.total}</div>
              </div>
              <div className="metric-subtle">running / total</div>
            </div>
          </div>

          <PageSection title="主机信息" description="只保留最常用于快速判断的一组信息。">
            <div className="info-list">
              <div className="info-item">
                <div className="info-label">主机名</div>
                <div className="info-value">{data.host.hostname}</div>
              </div>
              <div className="info-item">
                <div className="info-label">系统</div>
                <div className="info-value">{data.host.os}</div>
              </div>
              <div className="info-item">
                <div className="info-label">启动时长</div>
                <div className="info-value">{formatUptime(data.host.uptimeSec)}</div>
              </div>
              <div className="info-item">
                <div className="info-label">当前时间</div>
                <div className="info-value">{formatDateTime(data.host.currentTime)}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Load Average</div>
                <div className="info-value">{data.host.loadAvg.join(' / ')}</div>
              </div>
              <div className="info-item">
                <div className="info-label">CPU 核数</div>
                <div className="info-value">{data.host.cpuCores}</div>
              </div>
            </div>
          </PageSection>

          <PageSection title="异常提示" description="这些提示偏保守，目的是尽快判断是否值得 SSH 上去继续看。">
            {data.anomalies.length === 0 ? (
              <div className="empty-state">当前未检测到异常。</div>
            ) : (
              <div className="stack">
                {data.anomalies.map((item) => (
                  <div key={item.code} className={`alert ${item.level === 'critical' ? 'error' : 'warn'}`}>
                    <strong>{item.code}</strong>：{item.message}
                  </div>
                ))}
              </div>
            )}
          </PageSection>

          <PageSection title="摘要" description="模块级可用性 + 关键对象规模。">
            <div className="card-grid">
              <div className="card">
                <div className="metric-label">Docker 可用性</div>
                <div style={{ marginTop: 10 }}>
                  <Badge tone={data.docker.available ? 'success' : 'danger'}>{data.docker.available ? '可用' : '不可用'}</Badge>
                </div>
                {!data.docker.available && <div className="muted" style={{ marginTop: 10 }}>{data.docker.message}</div>}
              </div>
              <div className="card">
                <div className="metric-label">服务可用性</div>
                <div style={{ marginTop: 10 }}>
                  <Badge tone={data.services.available ? 'success' : 'danger'}>{data.services.available ? '可用' : '不可用'}</Badge>
                </div>
                {!data.services.available && <div className="muted" style={{ marginTop: 10 }}>{data.services.message}</div>}
              </div>
              <div className="card metric-card">
                <div>
                  <div className="metric-label">关注服务</div>
                  <div className="metric-value">{data.services.watched}</div>
                </div>
              </div>
              <div className="card metric-card">
                <div>
                  <div className="metric-label">失败服务</div>
                  <div className="metric-value">{data.services.failed}</div>
                </div>
              </div>
            </div>
          </PageSection>

          <PageSection title="快捷入口" description="保留你最常打开的 URL、命令提示与文档链接。">
            {data.shortcuts.length === 0 ? (
              <div className="empty-state">暂无快捷入口，请到 Settings 配置。</div>
            ) : (
              <div className="stack">
                {data.shortcuts.map((item) => (
                  <div key={item.id} className="card">
                    <div className="toolbar-spread">
                      <div>
                        <strong>{item.title}</strong> <span className="muted">({item.type})</span>
                        <div className="muted" style={{ marginTop: 6 }}>{item.value}</div>
                      </div>
                      <div className="button-row">
                        {item.type === 'url' ? (
                          <a className="button secondary" href={item.value} target="_blank" rel="noreferrer">打开</a>
                        ) : null}
                        <button className="button secondary" onClick={() => navigator.clipboard.writeText(item.value)}>
                          复制
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </PageSection>
        </>
      )}
    </div>
  );
}
