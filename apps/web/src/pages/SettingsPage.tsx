import type { RuntimeCapabilities, Shortcut, WatchedService } from '@joey-panel/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { apiFetch } from '../api/client';
import { useAuth } from '../app/auth';
import { Badge } from '../components/common/Badge';
import { ErrorNotice } from '../components/common/ErrorNotice';
import { PageSection } from '../components/common/PageSection';
import { useToast } from '../hooks/useToast';
import { getUserFacingError } from '../lib/errors';

export function SettingsPage() {
  const { csrfToken } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '' });
  const [watchedName, setWatchedName] = useState('');
  const [shortcutForm, setShortcutForm] = useState({ id: '', title: '', type: 'url', value: '', sortOrder: 0 });

  const watchedQuery = useQuery({ queryKey: ['settings', 'watched'], queryFn: () => apiFetch<WatchedService[]>('/api/settings/watched-services') });
  const shortcutsQuery = useQuery({ queryKey: ['settings', 'shortcuts'], queryFn: () => apiFetch<Shortcut[]>('/api/settings/shortcuts') });
  const capsQuery = useQuery({ queryKey: ['settings', 'caps'], queryFn: () => apiFetch<RuntimeCapabilities>('/api/settings/runtime-capabilities') });

  const handleErrorToast = (error: unknown) => {
    const resolved = getUserFacingError(error);
    toast.push('error', resolved.message, resolved.title);
  };

  const changePasswordMutation = useMutation({
    mutationFn: () => apiFetch('/api/auth/password', { method: 'POST', body: JSON.stringify(passwordForm) }, csrfToken),
    onSuccess: () => {
      toast.push('success', '密码修改成功。', '设置已更新');
      setPasswordForm({ currentPassword: '', newPassword: '' });
    },
    onError: handleErrorToast,
  });

  const createWatchedMutation = useMutation({
    mutationFn: () => apiFetch('/api/settings/watched-services', { method: 'POST', body: JSON.stringify({ serviceName: watchedName }) }, csrfToken),
    onSuccess: async () => {
      toast.push('success', '关注服务已添加。', '设置已更新');
      setWatchedName('');
      await queryClient.invalidateQueries({ queryKey: ['settings', 'watched'] });
    },
    onError: handleErrorToast,
  });

  const deleteWatchedMutation = useMutation({
    mutationFn: (name: string) => apiFetch(`/api/settings/watched-services/${name}`, { method: 'DELETE' }, csrfToken),
    onSuccess: async () => {
      toast.push('success', '关注服务已删除。', '设置已更新');
      await queryClient.invalidateQueries({ queryKey: ['settings', 'watched'] });
    },
    onError: handleErrorToast,
  });

  const saveShortcutMutation = useMutation({
    mutationFn: () => {
      const method = shortcutForm.id ? 'PUT' : 'POST';
      const path = shortcutForm.id ? `/api/settings/shortcuts/${shortcutForm.id}` : '/api/settings/shortcuts';
      return apiFetch(path, {
        method,
        body: JSON.stringify({
          title: shortcutForm.title,
          type: shortcutForm.type,
          value: shortcutForm.value,
          sortOrder: Number(shortcutForm.sortOrder),
        }),
      }, csrfToken);
    },
    onSuccess: async () => {
      toast.push('success', '快捷入口已保存。', '设置已更新');
      setShortcutForm({ id: '', title: '', type: 'url', value: '', sortOrder: 0 });
      await queryClient.invalidateQueries({ queryKey: ['settings', 'shortcuts'] });
    },
    onError: handleErrorToast,
  });

  const deleteShortcutMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/settings/shortcuts/${id}`, { method: 'DELETE' }, csrfToken),
    onSuccess: async () => {
      toast.push('success', '快捷入口已删除。', '设置已更新');
      await queryClient.invalidateQueries({ queryKey: ['settings', 'shortcuts'] });
    },
    onError: handleErrorToast,
  });

  return (
    <div className="stack">
      <div className="page-hero glass-animate-in">
        <div className="page-kicker">control surface</div>
        <h1 className="page-title">Settings</h1>
        <p className="muted">修改密码、管理 watched services、配置快捷入口，并确认当前宿主机是否具备预期运行能力。</p>
      </div>

      <PageSection title="修改登录密码" description="当前版本保持单用户模型，所以密码质量和访问边界比多用户权限系统更重要。">
        <div className="form-grid two-col">
          <input className="input" type="password" placeholder="当前密码" value={passwordForm.currentPassword} onChange={(e) => setPasswordForm((s) => ({ ...s, currentPassword: e.target.value }))} />
          <input className="input" type="password" placeholder="新密码（至少 8 位）" value={passwordForm.newPassword} onChange={(e) => setPasswordForm((s) => ({ ...s, newPassword: e.target.value }))} />
        </div>
        <div className="button-row">
          <button className="button primary" onClick={() => changePasswordMutation.mutate()}>更新密码</button>
        </div>
      </PageSection>

      <PageSection title="关注服务名单" description="只把真正值得在面板里观察和重启的服务放进白名单，避免页面变成完整 systemd 控制台。">
        <div className="form-grid">
          <div className="button-row">
            <input className="input" placeholder="例如 caddy.service" value={watchedName} onChange={(e) => setWatchedName(e.target.value)} />
            <button className="button primary" onClick={() => createWatchedMutation.mutate()}>添加</button>
          </div>
          {watchedQuery.error ? <ErrorNotice error={watchedQuery.error} compact /> : null}
          <div className="stack">
            {watchedQuery.data?.map((item) => (
              <div key={item.id} className="card">
                <div className="toolbar-spread">
                  <div>
                    <strong>{item.serviceName}</strong>
                    <div className="muted">创建于 {new Date(item.createdAt).toLocaleString()}</div>
                  </div>
                  <button className="button danger" onClick={() => deleteWatchedMutation.mutate(item.serviceName)}>删除</button>
                </div>
              </div>
            ))}
            {watchedQuery.data?.length === 0 && <div className="empty-state">暂无关注服务。</div>}
          </div>
        </div>
      </PageSection>

      <PageSection title="快捷入口管理" description="把 URL、SSH 命令提示、文档链接收进一个低摩擦入口层。">
        <div className="form-grid two-col">
          <input className="input" placeholder="标题" value={shortcutForm.title} onChange={(e) => setShortcutForm((s) => ({ ...s, title: e.target.value }))} />
          <select className="select" value={shortcutForm.type} onChange={(e) => setShortcutForm((s) => ({ ...s, type: e.target.value }))}>
            <option value="url">URL</option>
            <option value="command">Command</option>
            <option value="doc">Doc</option>
          </select>
          <input className="input" placeholder="值，例如 http://127.0.0.1:3000 或 ssh root@server" value={shortcutForm.value} onChange={(e) => setShortcutForm((s) => ({ ...s, value: e.target.value }))} />
          <input className="input" type="number" placeholder="排序" value={shortcutForm.sortOrder} onChange={(e) => setShortcutForm((s) => ({ ...s, sortOrder: Number(e.target.value) }))} />
        </div>
        <div className="button-row">
          <button className="button primary" onClick={() => saveShortcutMutation.mutate()}>{shortcutForm.id ? '更新入口' : '新增入口'}</button>
          {shortcutForm.id ? <button className="button secondary" onClick={() => setShortcutForm({ id: '', title: '', type: 'url', value: '', sortOrder: 0 })}>取消编辑</button> : null}
        </div>
        {shortcutsQuery.error ? <ErrorNotice error={shortcutsQuery.error} compact /> : null}
        <div className="stack">
          {shortcutsQuery.data?.map((item) => (
            <div key={item.id} className="card">
              <div className="toolbar-spread">
                <div>
                  <strong>{item.title}</strong> <span className="muted">({item.type})</span>
                  <div className="muted" style={{ marginTop: 4 }}>{item.value}</div>
                </div>
                <div className="button-row">
                  <button className="button secondary" onClick={() => setShortcutForm({ id: item.id, title: item.title, type: item.type, value: item.value, sortOrder: item.sortOrder })}>编辑</button>
                  <button className="button danger" onClick={() => deleteShortcutMutation.mutate(item.id)}>删除</button>
                </div>
              </div>
            </div>
          ))}
          {shortcutsQuery.data?.length === 0 && <div className="empty-state">暂无快捷入口。</div>}
        </div>
      </PageSection>

      <PageSection title="运行能力检查" description="这一页会告诉你 Joey Panel 只是“配置好了”，还是已经具备在真实 Linux 宿主机上工作的关键能力。">
        {capsQuery.error ? <ErrorNotice error={capsQuery.error} /> : null}
        <div className="stack">
          {capsQuery.data && Object.entries(capsQuery.data).map(([key, value]) => (
            <div key={key} className="card">
              <div className="toolbar-spread">
                <strong>{key}</strong>
                <Badge tone={value.available ? 'success' : 'danger'}>{value.available ? '可用' : '不可用'}</Badge>
              </div>
              <div className="muted" style={{ marginTop: 8 }}>{value.message}</div>
            </div>
          ))}
        </div>
      </PageSection>
    </div>
  );
}
