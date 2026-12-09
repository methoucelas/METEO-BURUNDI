'use strict';

/**
 * Client HTTP de l'API Open-Meteo Forecast.
 * Doc : https://open-meteo.com/en/docs
 *
 * Toutes les fonctions sont async et retournent les donnees brutes
 * de l'API (current / hourly / daily).
 */

const axios = require('axios');
const ApiError = require('../utils/ApiError');

const BASE_URL = process.env.OPEN_METEO_BASE_URL || 'https://api.open-meteo.com/v1/forecast';

const CURRENT_PARAMS = [
  'temperature_2m',
  'relative_humidity_2m',
  'apparent_temperature',
  'precipitation',
  'rain',
  'precipitation_probability',
  'weather_code',
  'wind_speed_10m',
  'wind_direction_10m',
  'surface_pressure',
  'is_day',
].join(',');

const HOURLY_PARAMS = [
  'temperature_2m',
  'relative_humidity_2m',
  'precipitation_probability',
  'precipitation',
  'rain',
  'weather_code',
  'wind_speed_10m',
].join(',');

const DAILY_PARAMS = [
  'weather_code',
  'temperature_2m_max',
  'temperature_2m_min',
  'precipitation_sum',
  'rain_sum',
  'precipitation_probability_max',
  'wind_speed_10m_max',
].join(',');

const client = axios.create({
  timeout: Number(process.env.OPEN_METEO_TIMEOUT_MS) || 15000,
});

/**
 * Appel HTTP avec une seule reprise en cas de timeout/erreur reseau.
 * @param {{latitude: number, longitude: number, days?: number}|{latitude: number, longitude: number}} params
 * @param {object} axiosParams
 */
async function requestWithRetry(axiosParams) {
  try {
    const { data } = await client.get(BASE_URL, { params: axiosParams });
    return data;
  } catch (err) {
    const retriable =
      err.code === 'ECONNABORTED' || err.code === 'ECONNRESET' || !err.response;
    if (retriable) {
      console.warn('[Open-Meteo] Nouvelle tentative après erreur réseau...');
      const { data } = await client.get(BASE_URL, { params: axiosParams });
      return data;
    }
    console.error('[Open-Meteo]', err.response.status, JSON.stringify(err.response.data));
    throw new ApiError(502, 'Le service météo Open-Meteo a refusé la requête');
  }
}

/**
 * Recupere meteo actuelle, horaire et previsions journalieres.
 * @param {{latitude: number, longitude: number, days?: number}} params
 * @returns {Promise<{current: object, hourly: object, daily: object, timezone: string, latitude: number, longitude: number}>}
 */
async function fetchForecast({ latitude, longitude, days = 7 }) {
  try {
    return await requestWithRetry({
      latitude,
      longitude,
      current: CURRENT_PARAMS,
      hourly: HOURLY_PARAMS,
      daily: DAILY_PARAMS,
      timezone: 'auto',
      forecast_days: Math.min(Math.max(Number(days) || 7, 1), 16),
    });
  } catch (err) {
    if (err instanceof ApiError) throw err;
    console.error('[Open-Meteo]', err.message);
    throw new ApiError(502, 'Service météo Open-Meteo indisponible pour le moment');
  }
}

/**
 * Recupere uniquement la meteo actuelle (leger).
 * @param {{latitude: number, longitude: number}} params
 */
async function fetchCurrent({ latitude, longitude }) {
  try {
    return await requestWithRetry({
      latitude,
      longitude,
      current: CURRENT_PARAMS,
      timezone: 'auto',
    });
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(502, 'Service météo Open-Meteo indisponible pour le moment');
  }
}

/**
 * Recupere les totaux journaliers (pluie) sur une fenetre passe + futur,
 * utilise par la tendance 4 semaines et le planning du mois.
 * @param {{latitude: number, longitude: number, pastDays?: number, forecastDays?: number}} params
 */
async function fetchDaily({ latitude, longitude, pastDays = 34, forecastDays = 7 }) {
  try {
    return await requestWithRetry({
      latitude,
      longitude,
      daily: 'precipitation_sum,precipitation_probability_max,weather_code',
      timezone: 'auto',
      past_days: Math.min(Math.max(Number(pastDays) || 34, 0), 92),
      forecast_days: Math.min(Math.max(Number(forecastDays) || 7, 1), 16),
    });
  } catch (err) {
    if (err instanceof ApiError) throw err;
    console.error('[Open-Meteo]', err.message);
    throw new ApiError(502, 'Service météo Open-Meteo indisponible pour le moment');
  }
}

module.exports = { fetchForecast, fetchCurrent, fetchDaily };
