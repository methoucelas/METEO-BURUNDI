import api from './api';

const unwrap = (res) => res.data?.data ?? res.data;
const unwrapList = (res) => {
  const d = unwrap(res);
  if (Array.isArray(d)) return d;
  if (Array.isArray(d?.items)) return d.items;
  return [];
};

/**
 * Localités favorites de l'utilisateur connecté.
 * Chaque item : { favorite_id, locality_id, name, latitude, longitude,
 *                 commune_name, province_name, added_at }
 */
export const list = () => api.get('/favorites').then(unwrapList);
export const add = (localityId) => api.post(`/favorites/${localityId}`).then(unwrap);
export const remove = (localityId) => api.delete(`/favorites/${localityId}`).then(unwrap);
