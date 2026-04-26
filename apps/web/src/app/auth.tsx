import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { LoginResponse, MeResponse } from '@joey-panel/shared';
import { apiFetch } from '../api/client';

interface AuthContextValue {
  loading: boolean;
  authenticated: boolean;
  username: string | null;
  csrfToken: string | null;
  needsSetup: boolean;
  refresh: () => Promise<void>;
  login: (password: string) => Promise<void>;
  setup: (password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [username, setUsername] = useState<string | null>(null);
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [needsSetup, setNeedsSetup] = useState(false);

  const refresh = async () => {
    const result = await apiFetch<MeResponse>('/api/auth/me');
    setAuthenticated(result.authenticated);
    setUsername(result.user?.username ?? null);
    setCsrfToken(result.csrfToken ?? null);
    setNeedsSetup(Boolean(result.needsSetup));
  };

  useEffect(() => {
    refresh().finally(() => setLoading(false));
  }, []);

  const login = async (password: string) => {
    const result = await apiFetch<LoginResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ password }),
    });
    setAuthenticated(true);
    setUsername(result.user.username);
    setCsrfToken(result.csrfToken);
    setNeedsSetup(false);
  };

  const setup = async (password: string) => {
    await apiFetch('/api/auth/setup', {
      method: 'POST',
      body: JSON.stringify({ password }),
    });
    await login(password);
  };

  const logout = async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' }, csrfToken);
    setAuthenticated(false);
    setUsername(null);
    setCsrfToken(null);
  };

  const value = useMemo(
    () => ({ loading, authenticated, username, csrfToken, needsSetup, refresh, login, setup, logout }),
    [loading, authenticated, username, csrfToken, needsSetup],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
