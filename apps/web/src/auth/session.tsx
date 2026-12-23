import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { api, setUnauthorizedHandler, tokenStore } from '../api/client';
import type { AuthResponse } from '../api/types';

interface Session {
  isLoggedIn: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: { email: string; password: string; name: string; role?: string; city?: string }) => Promise<void>;
  logout: () => void;
}

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [token, setToken] = useState(() => tokenStore.get());

  const start = useCallback(
    (res: AuthResponse) => {
      tokenStore.set(res.accessToken);
      qc.clear();
      setToken(res.accessToken);
    },
    [qc],
  );

  const logout = useCallback(() => {
    tokenStore.clear();
    qc.clear();
    setToken(null);
  }, [qc]);

  useEffect(() => setUnauthorizedHandler(logout), [logout]);

  const value = useMemo<Session>(
    () => ({
      isLoggedIn: !!token,
      login: async (email, password) =>
        start(await api<AuthResponse>('/auth/login', { method: 'POST', body: { email, password } })),
      register: async (data) =>
        start(await api<AuthResponse>('/auth/register', { method: 'POST', body: data })),
      logout,
    }),
    [token, start, logout],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession debe usarse dentro de <SessionProvider>');
  return ctx;
}

/** Protege las rutas privadas: sin sesión, manda al inicio de sesión. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { isLoggedIn } = useSession();
  const location = useLocation();
  if (!isLoggedIn) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}
