import api from './api';

const unwrap = (res) => res.data?.data ?? res.data;
const unwrapList = (res) => {
  const d = unwrap(res);
  if (Array.isArray(d)) return d;
  if (Array.isArray(d?.items)) return d.items;
  return [];
};

// Météo complète (actuel + aujourd'hui/demain + 7 jours) d'une localité
export const getWeatherByLocality = (localityId) =>
  api.get(`/weather/locality/${localityId}`).then(unwrap);

// Météo actuelle pour des coordonnées (léger : carte, localités voisines)
// → renvoie directement l'objet `current` de la réponse
export const getCurrentByCoords = async (latitude, longitude) => {
  const d = await api.get('/weather/current', { params: { latitude, longitude } }).then(unwrap);
  return d?.current ?? d;
};

// Prévisions 7 jours (lecture seule — source Open-Meteo)
export const getForecast = (localityId) =>
  api.get(`/forecasts/locality/${localityId}`).then(unwrap);

// Historique des observations en base
export const getObservations = (localityId) =>
  api.get(`/weather/observations/${localityId}`).then(unwrap);

// Analyse météo (moteur rule-based ou futur modèle Python)
export const analyzeWeather = (localityId) =>
  api.post(`/analysis/locality/${localityId}`).then(unwrap);

// Historique des analyses enregistrées : { locality, analyses }
export const getAnalyses = (localityId) =>
  api.get(`/analysis/locality/${localityId}`).then(unwrap);

// Statut des moteurs d'analyse (diagnostic)
export const getAnalysisStatus = () => api.get('/analysis/status').then(unwrap);

// Tendance de la pluie sur 4 semaines + planning du mois (données réelles)
// → { weeks: [{label, mm, wet_days, dry_days}], month: {label, wet_days, dry_days}, trend }
export const getRainTrend = (localityId) =>
  api.get(`/analysis/rain-trend/${localityId}`).then(unwrap);
