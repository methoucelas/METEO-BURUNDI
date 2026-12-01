'use strict';

/**
 * Codes meteo WMO (Open-Meteo) → libelles et categories en francais.
 * Source : https://open-meteo.com/en/docs (WMO Weather interpretation codes)
 */

const WEATHER_CODES = {
  0: { label: 'Ciel dégagé', category: 'clair' },
  1: { label: 'Principalement dégagé', category: 'clair' },
  2: { label: 'Partiellement nuageux', category: 'nuageux' },
  3: { label: 'Couvert', category: 'nuageux' },
  45: { label: 'Brouillard', category: 'brouillard' },
  48: { label: 'Brouillard givrant', category: 'brouillard' },
  51: { label: 'Bruine légère', category: 'pluie' },
  53: { label: 'Bruine modérée', category: 'pluie' },
  55: { label: 'Bruine dense', category: 'pluie' },
  56: { label: 'Bruine givrante légère', category: 'pluie' },
  57: { label: 'Bruine givrante dense', category: 'pluie' },
  61: { label: 'Pluie légère', category: 'pluie' },
  63: { label: 'Pluie modérée', category: 'pluie' },
  65: { label: 'Pluie forte', category: 'pluie' },
  66: { label: 'Pluie givrante légère', category: 'pluie' },
  67: { label: 'Pluie givrante forte', category: 'pluie' },
  71: { label: 'Neige légère', category: 'neige' },
  73: { label: 'Neige modérée', category: 'neige' },
  75: { label: 'Neige forte', category: 'neige' },
  77: { label: 'Grains de neige', category: 'neige' },
  80: { label: 'Averses de pluie', category: 'pluie' },
  81: { label: 'Averses de pluie modérées', category: 'pluie' },
  82: { label: 'Averses de pluie violentes', category: 'pluie' },
  85: { label: 'Averses de neige', category: 'neige' },
  86: { label: 'Averses de neige fortes', category: 'neige' },
  95: { label: 'Orage', category: 'orage' },
  96: { label: 'Orage avec grêle légère', category: 'orage' },
  99: { label: 'Orage avec grêle forte', category: 'orage' },
};

/**
 * @param {number|null|undefined} code
 * @returns {{label: string, category: string}}
 */
function describeWeatherCode(code) {
  if (code === null || code === undefined) {
    return { label: 'Non disponible', category: 'inconnu' };
  }
  return WEATHER_CODES[code] || { label: `Code météo ${code}`, category: 'inconnu' };
}

/** Compass en degres → libelle francais. */
function degreesToCompass(deg) {
  if (deg === null || deg === undefined) return null;
  const directions = [
    'N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
    'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO',
  ];
  const index = Math.round((((deg % 360) + 360) % 360) / 22.5) % 16;
  return directions[index];
}

module.exports = { WEATHER_CODES, describeWeatherCode, degreesToCompass };
