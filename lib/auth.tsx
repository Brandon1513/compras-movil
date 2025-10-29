// lib/auth.tsx
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, setAuthToken } from './api';

export type User = {
  id: number;
  name: string;
  email: string;
  roles?: string[];  // <- aseguramos strings
  role?: string;     // primer rol como atajo
};

function normalizeUser(raw: any): User {
  const roleNames: string[] = Array.isArray(raw?.roles)
    ? raw.roles
        .map((r: any) => (typeof r === 'string' ? r : r?.name))
        .filter(Boolean)
    : [];
  return {
    id: raw.id,
    name: raw.name,
    email: raw.email,
    roles: roleNames,
    role: roleNames[0],
  };
}

type AuthCtx = {
  token: string | null;
  user: User | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  hasRole: (r: string) => boolean;
};

const Ctx = createContext<AuthCtx>({} as any);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser]   = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      const [t, u] = await Promise.all([
        AsyncStorage.getItem('token'),
        AsyncStorage.getItem('user'),
      ]);
      if (t) { setToken(t); setAuthToken(t); }
      if (u) {
        try { setUser(normalizeUser(JSON.parse(u))); } catch {}
      }
      setReady(true);
    })();
  }, []);

  const refreshUser = async () => {
    if (!token) return;
    const { data } = await api.get('/me');
    const nu = normalizeUser(data);
    setUser(nu);
    await AsyncStorage.setItem('user', JSON.stringify(nu));
  };

  const login = async (email: string, password: string) => {
    const { data } = await api.post('/login', { email, password });
    const t: string = data.token;
    setToken(t);
    setAuthToken(t);
    await AsyncStorage.setItem('token', t);

    if (data.user) {
      const nu = normalizeUser(data.user);
      setUser(nu);
      await AsyncStorage.setItem('user', JSON.stringify(nu));
    } else {
      await refreshUser();
    }
  };

  const logout = async () => {
    try { if (token) await api.post('/logout'); } catch {}
    await Promise.all([
      AsyncStorage.removeItem('token'),
      AsyncStorage.removeItem('user'),
    ]);
    setAuthToken(null);
    setToken(null);
    setUser(null);
    router.replace('/(auth)/login');
  };

  useEffect(() => {
    if (ready && token && !user) {
      refreshUser().catch(() => {});
    }
  }, [ready, token, user]);

  const hasRole = (r: string) => user?.roles?.includes(r) ?? false;

  return (
    <Ctx.Provider value={{ token, user, ready, login, logout, refreshUser, hasRole }}>
      {children}
    </Ctx.Provider>
  );
};

export const useAuth = () => useContext(Ctx);
