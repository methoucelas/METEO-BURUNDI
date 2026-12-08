import api from './api';

const unwrap = (res) => res.data?.data ?? res.data;

// Alertes de mauvaise météo pour une localité (public)
export const getAlerts = (localityId) =>
  api.get(`/alerts/locality/${localityId}`).then(unwrap);
