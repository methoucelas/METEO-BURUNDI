import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL });

// URL absolue d'un fichier statique de l'API (/uploads/... )
export const assetUrl = (p) => {
  if (!p) return null;
  if (/^https?:\/\//.test(p)) return p;
  const base = (import.meta.env.VITE_API_URL || '').replace(/\/api\/?$/, '');
  return `${base}${p}`;
};

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    // Session expirée : retour à la connexion
    if (err.response?.status === 401 && !err.config?.url?.includes('/auth/login')) {
      localStorage.clear();
      window.location.href = '/admin/login';
    }
    return Promise.reject(err);
  }
);

export default api;
