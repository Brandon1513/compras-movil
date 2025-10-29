// hooks/useApi.ts
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';

export const useApi = () => {
  const { token } = useAuth();
  return {
    get: (url: string, cfg: any = {}) =>
      api.get(url, { ...cfg, headers: { ...(cfg.headers || {}), Authorization: `Bearer ${token}` } }),
    post: (url: string, body: any, cfg: any = {}) =>
      api.post(url, body, { ...cfg, headers: { ...(cfg.headers || {}), Authorization: `Bearer ${token}` } }),
  };
};
