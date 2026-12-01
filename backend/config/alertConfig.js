'use strict';

/**
 * Configuration du module d'alertes meteo (mauvaises conditions).
 * Seuils configurables via variables d'environnement.
 */

const num = (value, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

module.exports = {
  /** Codes meteo WMO consideres comme orageux. */
  stormCodes: [95, 96, 99],

  /** Codes brouillard. */
  fogCodes: [45, 48],

  thresholds: {
    // Pluie (mm/jour)
    heavyRainMm: num(process.env.ALERT_HEAVY_RAIN_MM, 20),
    // Probabilite de pluie (%)
    rainProbability: num(process.env.ALERT_RAIN_PROBABILITY, 90),
    // Vent (km/h)
    windWarning: num(process.env.ALERT_WIND_WARNING_KMH, 50),
    windDanger: num(process.env.ALERT_WIND_DANGER_KMH, 70),
    // Temperatures (°C)
    heatMax: num(process.env.ALERT_HEAT_MAX_C, 35),
    coldMin: num(process.env.ALERT_COLD_MIN_C, 10),
  },

  /** Nombre de jours de previsions scannees. */
  forecastDays: 7,
};
