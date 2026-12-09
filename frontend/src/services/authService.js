import api from './api';

// Réponse backend : { success, message, data: { token, user } }
// On extrait data pour obtenir directement { token, user }.
export const login = async (email, password) =>
  (await api.post('/auth/login', { email, password })).data.data;

// Inscription publique (utilisateur simple) → { token, user }
export const register = async (full_name, email, password) =>
  (await api.post('/auth/register', { full_name, email, password })).data.data;

// Profil de l'utilisateur connecté
export const getMe = () => api.get('/auth/me').then((r) => r.data?.data);

// Mise a jour du profil : { full_name?, email?, current_password?, new_password? }
export const updateMe = (body) => api.put('/auth/me', body).then((r) => r.data?.data);

// Suppression du compte (desactivation) : { current_password }
export const deleteMe = (current_password) =>
  api.delete('/auth/me', { data: { current_password } }).then((r) => r.data);

// Photo de profil : upload (FormData, champ "photo") et suppression
export const uploadPhoto = (file) => {
  const fd = new FormData();
  fd.append('photo', file);
  return api.post('/auth/me/photo', fd).then((r) => r.data?.data);
};

export const deletePhoto = () => api.delete('/auth/me/photo').then((r) => r.data?.data);
