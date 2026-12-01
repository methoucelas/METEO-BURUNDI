'use strict';

/**
 * Service meteo : orchestration Open-Meteo + persistance + mise en forme.
 *
 * Donnees reelles et actuelles (temps reel) pour n'importe quelle
 * localite du Burundi grace aux coordonnees geographiques.
 */

const ApiError = require('../utils/ApiError');
const { describeWeatherCode, degreesToCompass } = require('../utils/weatherCodes');
const { toDateISO } = require('../utils/dateUtils');
const openMeteoService = require('./openMeteoService');
const weatherModel = require('../models/weatherModel');
const locationModel = require('../models/locationModel');

/** Tranches horaires utiles a l'utilisateur (heure locale du Burundi). */
const PERIODS = [
  { key: 'nuit', label: 'Nuit', from: 0, to: 5 },
  { key: 'matin', label: 'Matin', from: 6, to: 11 },
  { key: 'apres_midi', label: 'Après-midi', from: 12, to: 17 },
  { key: 'soir', label: 'Soir', from: 18, to: 23 },
];

// ---------- MISE EN FORME ----------

function shapeCurrent(current) {
  const weather = describeWeatherCode(current.weather_code);
  return {
    time: current.time,
    temperature: current.temperature_2m,
    apparent_temperature: current.apparent_temperature,
    humidity: current.relative_humidity_2m,
    precipitation: current.precipitation,
    precipitation_probability: current.precipitation_probability,
    wind_speed: current.wind_speed_10m,
    wind_direction: current.wind_direction_10m,
    wind_direction_label: degreesToCompass(current.wind_direction_10m),
    pressure: current.surface_pressure,
    weather_code: current.weather_code,
    weather_label: weather.label,
    weather_category: weather.category,
    is_day: current.is_day === 1,
  };
}

/**
 * Regroupe les donnees horaires par date locale.
 * @returns {Map<string, Array<object>>}
 */
function groupHourlyByDate(hourly) {
  const byDate = new Map();
  const times = hourly.time || [];

  times.forEach((iso, i) => {
    const date = iso.slice(0, 10);
    const hour = Number(iso.slice(11, 13));
    if (!byDate.has(date)) byDate.set(date, []);
    byDate.get(date).push({
      hour,
      time: iso,
      temperature: hourly.temperature_2m?.[i],
      humidity: hourly.relative_humidity_2m?.[i],
      precipitation_probability: hourly.precipitation_probability?.[i],
      precipitation: hourly.precipitation?.[i],
      weather_code: hourly.weather_code?.[i],
      wind_speed: hourly.wind_speed_10m?.[i],
    });
  });

  return byDate;
}

/**
 * Decoupe une journee en periodes (nuit / matin / apres-midi / soir)
 * avec cumul de pluie et probabilite maximale.
 */
function buildPeriods(hours) {
  return PERIODS.map((period) => {
    const slice = hours.filter((h) => h.hour >= period.from && h.hour <= period.to);
    if (!slice.length) {
      return { ...period, hours: undefined, precipitation_sum: 0, rain_probability_max: null };
    }

    const precipitationSum = slice.reduce(
      (sum, h) => sum + (Number(h.precipitation) || 0),
      0
    );
    const probabilities = slice
      .map((h) => h.precipitation_probability)
      .filter((v) => v !== null && v !== undefined);

    // Heure la plus humide de la tranche → condition meteo representative
    const wettest = slice.reduce((a, b) =>
      (Number(a.precipitation) || 0) >= (Number(b.precipitation) || 0) ? a : b
    );
    const weather = describeWeatherCode(wettest.weather_code);

    return {
      key: period.key,
      label: period.label,
      from_hour: `${String(period.from).padStart(2, '0')}:00`,
      to_hour: `${String(period.to).padStart(2, '0')}:59`,
      precipitation_sum: Math.round(precipitationSum * 100) / 100,
      rain_probability_max: probabilities.length ? Math.max(...probabilities) : null,
      temperature_min: Math.min(...slice.map((h) => Number(h.temperature)).filter(Number.isFinite)),
      temperature_max: Math.max(...slice.map((h) => Number(h.temperature)).filter(Number.isFinite)),
      weather_code: wettest.weather_code,
      weather_label: weather.label,
      will_rain: precipitationSum >= 0.1 || (probabilities.length && Math.max(...probabilities) >= 60),
    };
  });
}

/** Resumed journalier a partir des donnees horaires. */
function buildDaySummary(date, hours) {
  const humidityValues = hours
    .map((h) => h.humidity)
    .filter((v) => v !== null && v !== undefined);
  const humidityAvg = humidityValues.length
    ? Math.round(humidityValues.reduce((a, b) => a + b, 0) / humidityValues.length)
    : null;

  const totalPrecipitation = hours.reduce((sum, h) => sum + (Number(h.precipitation) || 0), 0);

  return {
    date,
    periods: buildPeriods(hours),
    humidity_avg: humidityAvg,
    precipitation_total: Math.round(totalPrecipitation * 100) / 100,
  };
}

/** Previsions 7 jours (tableaux journaliers Open-Meteo → objets). */
function shapeDaily(daily, hourlyByDate) {
  const dates = daily.time || [];

  return dates.map((date, i) => {
    const weather = describeWeatherCode(daily.weather_code?.[i]);
    const hours = hourlyByDate.get(date) || [];
    const humidityValues = hours
      .map((h) => h.humidity)
      .filter((v) => v !== null && v !== undefined);
    const humidityAvg = humidityValues.length
      ? Math.round(humidityValues.reduce((a, b) => a + b, 0) / humidityValues.length)
      : null;

    const rainProbability = daily.precipitation_probability_max?.[i] ?? null;
    const expectedRainfall = daily.precipitation_sum?.[i] ?? null;

    return {
      date,
      temperature_min: daily.temperature_2m_min?.[i] ?? null,
      temperature_max: daily.temperature_2m_max?.[i] ?? null,
      humidity: humidityAvg,
      rain_probability: rainProbability,
      expected_rainfall: expectedRainfall,
      wind_speed: daily.wind_speed_10m_max?.[i] ?? null,
      weather_code: daily.weather_code?.[i] ?? null,
      weather_label: weather.label,
      weather_category: weather.category,
      // Jour a risque : forte probabilite de pluie ou volume notable
      rain_risk:
        (rainProbability !== null && rainProbability >= 60) ||
        (expectedRainfall !== null && expectedRainfall >= 5),
    };
  });
}

// ---------- CACHE MEMOIRE (evite de surcharger l'API) ----------

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes : donnees quasi temps reel
const memoryCache = new Map();

function cacheGet(key) {
  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.expires > CACHE_TTL_MS) {
    memoryCache.delete(key);
    return null;
  }
  return entry.value;
}

function cacheSet(key, value) {
  if (memoryCache.size > 500) memoryCache.clear(); // eviction simple
  memoryCache.set(key, { value, expires: Date.now() });
}

// ---------- FONCTIONS PUBLIQUES ----------

/**
 * Meteo complete pour des coordonnees (actuel + horaire + 7 jours).
 * @param {{latitude: number, longitude: number, days?: number}} params
 */
async function getWeatherByCoordinates({ latitude, longitude, days = 7 }) {
  const cacheKey = `forecast|${latitude}|${longitude}|${days}`;
  const cached = cacheGet(cacheKey);
  if (cached) return cached;

  const data = await openMeteoService.fetchForecast({ latitude, longitude, days });

  const hourlyByDate = groupHourlyByDate(data.hourly || {});
  const dates = [...hourlyByDate.keys()].sort();
  const todayDate = dates[0];
  const tomorrowDate = dates[1];

  const payload = {
    location: {
      latitude: data.latitude ?? latitude,
      longitude: data.longitude ?? longitude,
      timezone: data.timezone,
    },
    current: shapeCurrent(data.current),
    today: todayDate ? buildDaySummary(todayDate, hourlyByDate.get(todayDate)) : null,
    tomorrow: tomorrowDate ? buildDaySummary(tomorrowDate, hourlyByDate.get(tomorrowDate)) : null,
    forecast: shapeDaily(data.daily || {}, hourlyByDate),
    fetched_at: new Date().toISOString(),
  };

  cacheSet(cacheKey, payload);
  return payload;
}

/**
 * Meteo actuelle seule (leger) pour des coordonnees.
 */
async function getCurrentByCoordinates({ latitude, longitude }) {
  const cacheKey = `current|${latitude}|${longitude}`;
  const cached = cacheGet(cacheKey);
  if (cached) return cached;

  const data = await openMeteoService.fetchCurrent({ latitude, longitude });
  const payload = {
    location: {
      latitude: data.latitude ?? latitude,
      longitude: data.longitude ?? longitude,
      timezone: data.timezone,
    },
    current: shapeCurrent(data.current),
    fetched_at: new Date().toISOString(),
  };

  cacheSet(cacheKey, payload);
  return payload;
}

/**
 * Charge une localite depuis la BDD (404 si inexistante).
 */
async function loadLocality(localityId) {
  const locality = await locationModel.findLocalityById(localityId);
  if (!locality) throw ApiError.notFound('Localité introuvable');
  return locality;
}

/**
 * Meteo complete pour une localite du Burundi :
 * donnees REELLES en temps reel + sauvegarde en base.
 * Secours : si l'API tombe, retourne la derniere prevision en base.
 */
async function getWeatherByLocality(localityId) {
  const locality = await loadLocality(localityId);
  const latitude = Number(locality.latitude);
  const longitude = Number(locality.longitude);

  let payload;
  let source = 'Open-Meteo';

  try {
    payload = await getWeatherByCoordinates({ latitude, longitude, days: 7 });
  } catch (err) {
    // Secours : donnees en base (moins fraiches mais disponibles)
    const cached = await weatherModel.getRecentForecasts(locality.id, 360);
    if (!cached.length) throw err;

    source = 'cache-local';
    payload = {
      location: { latitude, longitude, timezone: 'Africa/Bujumbura' },
      current: null,
      today: null,
      tomorrow: null,
      forecast: cached.map((f) => ({
        ...f,
        date: toDateISO(f.date),
        weather_label: describeWeatherCode(f.weather_code).label,
        weather_category: describeWeatherCode(f.weather_code).category,
        rain_risk:
          (f.rain_probability !== null && f.rain_probability >= 60) ||
          (f.expected_rainfall !== null && f.expected_rainfall >= 5),
      })),
      fetched_at: new Date().toISOString(),
      stale: true,
    };
  }

  // Persistance (best effort : ne bloque jamais la reponse)
  persistInBackground(locality.id, payload, source);

  return {
    locality: {
      id: locality.id,
      name: locality.name,
      commune: locality.commune_name,
      province: locality.province_name,
      latitude,
      longitude,
    },
    ...payload,
    source,
  };
}

/**
 * Previsions 7 jours pour une localite.
 */
async function getForecastByLocality(localityId) {
  const full = await getWeatherByLocality(localityId);
  return {
    locality: full.locality,
    forecast: full.forecast,
    fetched_at: full.fetched_at,
    source: full.source,
  };
}

/**
 * Historique des observations enregistrees pour une localite.
 */
async function getObservationsByLocality(localityId, limit = 24) {
  const locality = await loadLocality(localityId);
  const observations = await weatherModel.getObservations(locality.id, limit);
  return { locality, observations };
}

/**
 * Sauvegarde asynchrone observation + previsions (fire and forget).
 */
function persistInBackground(localityId, payload, source) {
  if (source !== 'Open-Meteo') return;

  setImmediate(async () => {
    try {
      if (payload.current) {
        const c = payload.current;
        await weatherModel.saveObservation({
          localityId,
          observation: {
            temperature: c.temperature,
            apparent_temperature: c.apparent_temperature,
            humidity: c.humidity,
            rainfall: c.precipitation,
            precipitation: c.precipitation,
            precipitation_probability: c.precipitation_probability,
            wind_speed: c.wind_speed,
            wind_direction: c.wind_direction,
            pressure: c.pressure,
            weather_code: c.weather_code,
            observation_time: c.time ? c.time.replace('T', ' ') : new Date().toISOString().slice(0, 19),
          },
        });
      }

      if (payload.forecast?.length) {
        await weatherModel.upsertForecasts(
          localityId,
          payload.forecast.map((f) => ({
            date: f.date,
            temperature_min: f.temperature_min,
            temperature_max: f.temperature_max,
            humidity: f.humidity,
            rain_probability: f.rain_probability,
            expected_rainfall: f.expected_rainfall,
            wind_speed: f.wind_speed,
            weather_code: f.weather_code,
          }))
        );
      }
    } catch (err) {
      console.warn(`[Weather] Persistance échouée (localité ${localityId}) :`, err.message);
    }
  });
}

module.exports = {
  getWeatherByCoordinates,
  getCurrentByCoordinates,
  getWeatherByLocality,
  getForecastByLocality,
  getObservationsByLocality,
  loadLocality,
};
