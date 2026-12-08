import api from './api';
import { crud } from './adminService';

const unwrap = (res) => res.data?.data ?? res.data;
const unwrapList = (res) => {
  const d = unwrap(res);
  if (Array.isArray(d)) return d;
  if (Array.isArray(d?.items)) return d.items;
  return [];
};

// Les routes de géolocalisation sont montées sous /api/locations
export const provincesService = {
  ...crud('/locations/provinces'),
};
export const communesService = {
  ...crud('/locations/communes'),
  list: (provinceId) =>
    api
      .get('/locations/communes', { params: provinceId ? { province_id: provinceId } : {} })
      .then(unwrapList),
};
export const localitiesService = {
  ...crud('/locations/localities'),
  get: (id) => api.get(`/locations/localities/${id}`).then(unwrap),
};

// Recherche rapide (barre de navigation) : GET /locations/search?q=
export const searchLocalities = (q, limit = 6) =>
  api.get('/locations/search', { params: { q, limit } }).then(unwrapList);
