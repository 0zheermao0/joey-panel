import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../app/auth';

const navItems = [
  { to: '/', title: 'Overview', hint: '一眼看清整机状态' },
  { to: '/docker', title: 'Docker', hint: '容器、日志与动作' },
  { to: '/services', title: 'Services', hint: 'watched / failed 服务' },
  { to: '/settings', title: 'Settings', hint: '密码、白名单、入口' },
];

export function AppLayout() {
  const { username, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div>
          <h1>Joey Panel</h1>
          <div className="sidebar-subtitle">Personal lightweight server cockpit</div>
        </div>

        <nav>
          {navItems.map((item) => (
            <NavLink key={item.to} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`} to={item.to} end={item.to === '/'}>
              <span className="nav-link-label">
                <span className="nav-link-title">{item.title}</span>
                <span className="nav-link-hint">{item.hint}</span>
              </span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer stack" style={{ gap: 8 }}>
          <div className="muted">设计方向</div>
          <div className="text-strong">低打扰观察窗</div>
          <div className="muted">只做高频查看、少量低风险操作，以及回到 CLI 的顺滑跳板。</div>
        </div>
      </aside>
      <main className="main">
        <div className="topbar">
          <div className="topbar-meta">
            <div className="muted">已登录用户</div>
            <strong>{username ?? 'admin'}</strong>
          </div>
          <div className="button-row">
            <button
              className="button secondary"
              onClick={async () => {
                await logout();
                navigate('/login');
              }}
            >
              退出登录
            </button>
          </div>
        </div>
        <Outlet />
      </main>
    </div>
  );
}
