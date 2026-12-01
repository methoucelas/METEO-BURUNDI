'use strict';

/**
 * Modeles de persistance meteo :
 * - weather_observations (historique des mesures actuelles)
 * - weather_forecasts    (previsions 7 jours, cle unique localite+date)
 */

const { query } = require('../config/database');

/**
 * Enregistre une observation meteo actuelle.
 * @param {{localityId: number, observation: object, dataSource?: string}} params
 */
async function saveObservation({ localityId, observation, dataSource = 'Open-Meteo' }) {
  const result = await query(
    `INSERT INTO weather_observations
       (locality_id, temperature, apparent_temperature, humidity, rainfall,
        precipitation, precipitation_probability, wind_speed, wind_direction,
        atmospheric_pressure, weather_code, observation_time, data_source)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      localityId,
      observation.temperature,
      observation.apparent_temperature,
      observation.humidity,
      observation.rainfall,
      observation.precipitation,
      observation.precipitation_probability,
      observation.wind_speed,
      observation.wind_direction,
      observation.pressure,
      observation.weather_code,
      observation.observation_time,
      dataSource,
    ]
  );
  return result.insertId;
}

/**
 * Enregistre (ou met a jour) les previsions journalieres.
 * Cle unique : (locality_id, forecast_date) → ON DUPLICATE KEY UPDATE.
 * @param {number} localityId
 * @param {Array<object>} forecasts
 */
async function upsertForecasts(localityId, forecasts) {
  if (!forecasts.length) return 0;

  const values = forecasts.map(() => '(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').join(', ');
  const params = [];

  for (const f of forecasts) {
    params.push(
      localityId,
      f.date,
      f.temperature_min,
      f.temperature_max,
      f.humidity,
      f.rain_probability,
      f.expected_rainfall,
      f.wind_speed,
      f.weather_code,
      f.data_source || 'Open-Meteo'
    );
  }

  const result = await query(
    `INSERT INTO weather_forecasts
       (locality_id, forecast_date, temperature_min, temperature_max, humidity,
        rain_probability, expected_rainfall, wind_speed, weather_code, data_source)
     VALUES ${values}
     ON DUPLICATE KEY UPDATE
       temperature_min = VALUES(temperature_min),
       temperature_max = VALUES(temperature_max),
       humidity = VALUES(humidity),
       rain_probability = VALUES(rain_probability),
       expected_rainfall = VALUES(expected_rainfall),
       wind_speed = VALUES(wind_speed),
       weather_code = VALUES(weather_code),
       fetched_at = CURRENT_TIMESTAMP`,
    params
  );
  return result.affectedRows;
}

/**
 * Dernieres previsions en base (secours si l'API est indisponible).
 * @param {number} localityId
 * @param {number} [maxAgeMinutes]
 */
async function getRecentForecasts(localityId, maxAgeMinutes = 180) {
  return query(
    `SELECT forecast_date AS date, temperature_min, temperature_max, humidity,
            rain_probability, expected_rainfall, wind_speed, weather_code,
            data_source, fetched_at
     FROM weather_forecasts
     WHERE locality_id = ?
       AND fetched_at >= (UTC_TIMESTAMP() - INTERVAL ? MINUTE)
     ORDER BY forecast_date`,
    [localityId, Number(maxAgeMinutes)]
  );
}

/**
 * Derniere observation enregistree pour une localite.
 * @param {number} localityId
 * @param {number} [limit]
 */
async function getObservations(localityId, limit = 24) {
  return query(
    `SELECT temperature, apparent_temperature, humidity, rainfall, precipitation,
            precipitation_probability, wind_speed, wind_direction,
            atmospheric_pressure, weather_code, observation_time, fetched_at, data_source
     FROM weather_observations
     WHERE locality_id = ?
     ORDER BY observation_time DESC
     LIMIT ?`,
    [localityId, Number(limit)]
  );
}

module.exports = { saveObservation, upsertForecasts, getRecentForecasts, getObservations };
