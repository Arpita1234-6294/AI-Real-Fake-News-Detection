import axios from 'axios';

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api';

const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Normalize request URLs so '/api/auth/login' or '/auth/login' both work seamlessly
api.interceptors.request.use(
  (config) => {
    // If baseURL ends with '/api' and requested URL starts with '/api', strip the prefix
    if (baseURL.endsWith('/api') && config.url && config.url.startsWith('/api')) {
      config.url = config.url.substring(4); // removes '/api'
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
