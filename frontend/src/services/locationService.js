import api from './api';

const unwrap = (res) => res.data?.data ?? res.data;
const unwrapList = (res) => {
  const d = unwrap(res);
  if (Array.isArray(d)) return d;
  if (Array.isArray(d?.items)) return d.items;
  return [];
};

// Les routes de géolocalisation sont montées sous /api/locations
export const provincesService = {
  list: () => api.get('/locations/provinces').then(unwrapList),
};
export const communesService = {
  list: (provinceId) =>
    api
      .get('/locations/communes', { params: provinceId ? { province_id: provinceId } : {} })
      .then(unwrapList),
};
export const localitiesService = {
  list: () => api.get('/locations/localities').then(unwrapList),
  get: (id) => api.get(`/locations/localities/${id}`).then(unwrap),
};

// Recherche rapide (barre de navigation) : GET /locations/search?q=
export const searchLocalities = (q, limit = 6) =>
  api.get('/locations/search', { params: { q, limit } }).then(unwrapList);
