import axios from 'axios';

// If VITE_API_BASE_URL is defined (e.g. 'http://localhost:5000/api'), use it, otherwise fall back to Vite proxy '/api'
const baseURL = import.meta.env.VITE_API_BASE_URL || '/api';

const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Normalize request URLs so that both '/api/auth/login' and '/auth/login' work seamlessly
api.interceptors.request.use(
  (config) => {
    // If baseURL already ends with '/api' and config.url starts with '/api', strip duplicate prefix
    if (baseURL.endsWith('/api') && config.url) {
      if (config.url.startsWith('/api/')) {
        config.url = config.url.replace(/^\/api/, '');
      } else if (config.url === '/api') {
        config.url = '/';
      }
    }

    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(error)
);

export default api;
