import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const api = axios.create({
  baseURL: API_BASE_URL
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('adesh_owner_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && window.location.pathname.startsWith('/owner/dashboard')) {
      localStorage.removeItem('adesh_owner_token');
      localStorage.removeItem('adesh_owner_user');
      window.location.href = '/owner/login';
    }
    return Promise.reject(error);
  }
);
