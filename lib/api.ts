import axios from 'axios';
import { API_BASE_URL } from '../constants/Config';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
});
export const setAuthToken = (token?: string) => {
  if (token) api.defaults.headers.common.Authorization = `Bearer ${token}`;
  else delete api.defaults.headers.common.Authorization;
};

export default api;