import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ApiError, authApi, clearToken, getToken, setToken } from '../api';
import type { User } from '../types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<User>;
  register: (body: { username: string; password: string; userName?: string; animal: string }) => Promise<User>;
  logout: () => void;
  refresh: () => Promise<void>;
  updateProfile: (body: { userName?: string; avatar?: string | null; animal?: string }) => Promise<void>;
  changePassword: (oldPassword: string, newPassword: string) => Promise<string>;
  deleteAccount: (password: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    if (!getToken()) {
      setLoading(false);
      return;
    }
    authApi
      .me()
      .then((data) => {
        if (!cancelled) setUser(data.user);
      })
      .catch((error) => {
        if (!cancelled && error instanceof ApiError && error.status === 401) {
          clearToken();
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const data = await authApi.login({ username, password });
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(
    async (body: { username: string; password: string; userName?: string; animal: string }) => {
      const data = await authApi.register(body);
      setToken(data.token);
      setUser(data.user);
      return data.user;
    },
    [],
  );

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
  }, []);

  const refresh = useCallback(async () => {
    if (!getToken()) return;
    try {
      const data = await authApi.me();
      setUser(data.user);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) logout();
    }
  }, [logout]);

  const updateProfile = useCallback(async (body: { userName?: string; avatar?: string | null; animal?: string }) => {
    const data = await authApi.updateProfile(body);
    setUser(data.user);
  }, []);

  const changePassword = useCallback(async (oldPassword: string, newPassword: string) => {
    const data = await authApi.changePassword({ oldPassword, newPassword });
    setToken(data.token);
    return data.message;
  }, []);

  const deleteAccount = useCallback(async (password: string) => {
    await authApi.deleteAccount(password);
    clearToken();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, loading, login, register, logout, refresh, updateProfile, changePassword, deleteAccount }),
    [user, loading, login, register, logout, refresh, updateProfile, changePassword, deleteAccount],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth 必须在 AuthProvider 内使用');
  return ctx;
}
