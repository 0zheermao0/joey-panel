import { createBrowserRouter, Navigate, Outlet, RouterProvider } from 'react-router-dom';
import { useAuth } from './auth';
import { AppLayout } from '../components/layout/AppLayout';
import { DockerPage } from '../pages/DockerPage';
import { LoginPage } from '../pages/LoginPage';
import { OverviewPage } from '../pages/OverviewPage';
import { ServicesPage } from '../pages/ServicesPage';
import { SettingsPage } from '../pages/SettingsPage';

function FullscreenState({ message }: { message: string }) {
  return (
    <div className="login-shell">
      <div className="login-card stack">
        <div className="page-kicker">Joey Panel</div>
        <div>
          <h1 className="page-title">{message}</h1>
          <p className="muted">正在准备当前会话与页面数据。</p>
        </div>
      </div>
    </div>
  );
}

function ProtectedLayout() {
  const { loading, authenticated } = useAuth();
  if (loading) return <FullscreenState message="加载中…" />;
  if (!authenticated) return <Navigate to="/login" replace />;
  return <AppLayout />;
}

function PublicRoute() {
  const { loading } = useAuth();
  if (loading) return <FullscreenState message="加载中…" />;
  return <Outlet />;
}

const router = createBrowserRouter([
  {
    element: <PublicRoute />,
    children: [{ path: '/login', element: <LoginPage /> }],
  },
  {
    path: '/',
    element: <ProtectedLayout />,
    children: [
      { index: true, element: <OverviewPage /> },
      { path: 'docker', element: <DockerPage /> },
      { path: 'docker/:name', element: <DockerPage /> },
      { path: 'services', element: <ServicesPage /> },
      { path: 'settings', element: <SettingsPage /> },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
