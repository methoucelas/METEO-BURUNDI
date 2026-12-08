import api from './api';

// Réponses backend : { success, message, data, meta }
const unwrap = (res) => res.data?.data ?? res.data;

// Les listes sont renvoyées soit en tableau direct (provinces, communes,
// localités), soit sous forme d'objet { items: [...] } (/users).
const unwrapList = (res) => {
  const d = unwrap(res);
  if (Array.isArray(d)) return d;
  if (Array.isArray(d?.items)) return d.items;
  return [];
};

export const crud = (path) => ({
  list: () => api.get(path).then(unwrapList),
  create: (body) => api.post(path, body).then(unwrap),
  update: (id, body) => api.put(`${path}/${id}`, body).then(unwrap),
  remove: (id) => api.delete(`${path}/${id}`),
});

export const usersService = {
  ...crud('/users'),

  // Photo de profil (multipart, champ « photo »)
  uploadPhoto: (id, file) => {
    const fd = new FormData();
    fd.append('photo', file);
    return api.post(`/users/${id}/photo`, fd).then(unwrap);
  },
  removePhoto: (id) => api.delete(`/users/${id}/photo`).then(unwrap),
};

// Statistiques du tableau de bord (étape 2 : route backend à créer)
export const getStats = () => api.get('/admin/stats').then(unwrap);

// Paramètres du site (étape 2 : route backend à créer)
export const getSettings = () => api.get('/admin/settings').then(unwrap);
export const saveSettings = (body) => api.put('/admin/settings', body).then(unwrap);
