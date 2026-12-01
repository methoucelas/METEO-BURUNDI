'use strict';

/**
 * Service d'alertes meteo : detecte les MAUVAISES CONDITIONS
 * (orage, pluie forte, vent violent, chaleur, froid, brouillard)
 * a partir des donnees actuelles et des previsions 7 jours.
 *
 * Les seuils sont configurables (config/alertConfig.js).
 * Les messages sont en francais et exploitables par les notifications.
 */

const config = require('../config/alertConfig');
const { describeWeatherCode } = require('../utils/weatherCodes');
const { toDateISO } = require('../utils/dateUtils');

/** Noms de jours/semaines en francais (sans dependance externe). */
const DAYS_FR = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MONTHS_FR = [
  'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
];

function formatFrenchDate(isoDate) {
  if (!isoDate) return '';
  // Supporte les chaines ISO et les objets Date (retours MySQL)
  const d =
    isoDate instanceof Date ? isoDate : new Date(`${String(isoDate).slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return String(isoDate);
  return `${DAYS_FR[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS_FR[d.getUTCMonth()]}`;
}

/**
 * Genere les alertes a partir d'une meteo complete
 * (meme format que weatherService.getWeatherByLocality).
 *
 * @param {{locality: object, current?: object, forecast: Array<object>}} weather
 * @returns {Array<{type: string, severity: 'info'|'warning'|'danger',
 *                  title: string, message: string, alert_date: string,
 *                  period: 'now'|'forecast'}>}
 */
function computeAlerts(weather) {
  const t = config.thresholds;
  const alerts = [];
  const name = weather.locality?.name || 'cette zone';
  const today = toDateISO(weather.forecast?.[0]?.date) || new Date().toISOString().slice(0, 10);

  const push = (alert) => {
    const key = `${alert.type}|${alert.alert_date}|${alert.period}`;
    if (!alerts.some((a) => `${a.type}|${a.alert_date}|${a.period}` === key)) alerts.push(alert);
  };

  // ---------- CONDITIONS EN COURS (temps reel) ----------
  const c = weather.current;
  if (c) {
    if (config.stormCodes.includes(c.weather_code)) {
      push({
        type: 'orage',
        severity: 'danger',
        period: 'now',
        alert_date: today,
        title: `Orage en cours à ${name}`,
        message: `Un orage est en cours à ${name} (${c.weather_label}). Température ${c.temperature} °C, pluie ${c.precipitation} mm/h. Restez à l'abri et évitez les déplacements.`,
      });
    }

    if (Number(c.wind_speed) >= t.windDanger) {
      push({
        type: 'vent_violent',
        severity: 'danger',
        period: 'now',
        alert_date: today,
        title: `Vent violent en cours à ${name}`,
        message: `Rafales de vent à ${c.wind_speed} km/h (${c.wind_direction_label}) en ce moment à ${name}. Risque de chutes d'objets : restez en sécurité.`,
      });
    } else if (Number(c.wind_speed) >= t.windWarning) {
      push({
        type: 'vent_fort',
        severity: 'warning',
        period: 'now',
        alert_date: today,
        title: `Vent fort en cours à ${name}`,
        message: `Vent soutenu à ${c.wind_speed} km/h en ce moment à ${name}.`,
      });
    }

    if (
      Number(c.precipitation_probability) >= t.rainProbability &&
      Number(c.precipitation) > 0 &&
      !config.stormCodes.includes(c.weather_code)
    ) {
      push({
        type: 'pluie_forte',
        severity: 'warning',
        period: 'now',
        alert_date: today,
        title: `Pluie en cours à ${name}`,
        message: `Pluie en cours à ${name} (${c.precipitation} mm, probabilité ${c.precipitation_probability} %). Prévoyez un imperméable.`,
      });
    }
  }

  // ---------- PREVISIONS 7 JOURS ----------
  for (const day of weather.forecast || []) {
    const dayDate = toDateISO(day.date) || today;
    const dateFr = formatFrenchDate(dayDate);
    const when = dayDate === today ? 'aujourd\'hui' : `le ${dateFr}`;

    if (config.stormCodes.includes(Number(day.weather_code))) {
      push({
        type: 'orage',
        severity: 'danger',
        period: 'forecast',
        alert_date: dayDate,
        title: `Orage prévu ${when} à ${name}`,
        message: `Orage prévu ${when} à ${name} : ${day.weather_label}. Prenez vos précautions.`,
      });
    }

    if (Number(day.expected_rainfall) >= t.heavyRainMm) {
      push({
        type: 'pluie_forte',
        severity: Number(day.expected_rainfall) >= t.heavyRainMm * 2 ? 'danger' : 'warning',
        period: 'forecast',
        alert_date: dayDate,
        title: `Fortes pluies prévues ${when} à ${name}`,
        message: `Cumul de pluie attendu : ${day.expected_rainfall} mm à ${name} ${when} (probabilité ${day.rain_probability} %). Risque de ruissellement et de routes glissantes.`,
      });
    } else if (Number(day.rain_probability) >= t.rainProbability && Number(day.expected_rainfall) >= 5) {
      push({
        type: 'pluie_probable',
        severity: 'warning',
        period: 'forecast',
        alert_date: dayDate,
        title: `Pluie très probable ${when} à ${name}`,
        message: `Probabilité de pluie de ${day.rain_probability} % et ${day.expected_rainfall} mm attendus à ${name} ${when}.`,
      });
    }

    if (Number(day.wind_speed) >= t.windDanger) {
      push({
        type: 'vent_violent',
        severity: 'danger',
        period: 'forecast',
        alert_date: dayDate,
        title: `Vent violent prévu ${when} à ${name}`,
        message: `Vent jusqu'à ${day.wind_speed} km/h prévu à ${name} ${when}.`,
      });
    } else if (Number(day.wind_speed) >= t.windWarning) {
      push({
        type: 'vent_fort',
        severity: 'warning',
        period: 'forecast',
        alert_date: dayDate,
        title: `Vent fort prévu ${when} à ${name}`,
        message: `Vent jusqu'à ${day.wind_speed} km/h prévu à ${name} ${when}.`,
      });
    }

    if (Number(day.temperature_max) >= t.heatMax) {
      push({
        type: 'chaleur',
        severity: 'warning',
        period: 'forecast',
        alert_date: dayDate,
        title: `Forte chaleur ${when} à ${name}`,
        message: `Jusqu'à ${day.temperature_max} °C attendus à ${name} ${when}. Hydratez-vous régulièrement et évitez le soleil entre 11h et 15h.`,
      });
    }

    if (Number(day.temperature_min) <= t.coldMin) {
      push({
        type: 'froid',
        severity: 'info',
        period: 'forecast',
        alert_date: dayDate,
        title: `Nuit fraîche ${when} à ${name}`,
        message: `Températures descendant à ${day.temperature_min} °C à ${name} ${when}. Prévoyez une couche chaude.`,
      });
    }

    if (config.fogCodes.includes(Number(day.weather_code))) {
      push({
        type: 'brouillard',
        severity: 'info',
        period: 'forecast',
        alert_date: dayDate,
        title: `Brouillard ${when} à ${name}`,
        message: `Brouillard attendu à ${name} ${when} : visibilité réduite, conduite prudente.`,
      });
    }
  }

  // Tri : danger > warning > info, puis par date
  const order = { danger: 0, warning: 1, info: 2 };
  alerts.sort(
    (a, b) => order[a.severity] - order[b.severity] || String(a.alert_date).localeCompare(String(b.alert_date))
  );

  return alerts;
}

/** Resume textuel des alertes (utile pour le chat et les reponses API). */
function summarizeAlerts(alerts) {
  if (!alerts.length) return 'Aucune alerte de mauvaise météo pour les prochains jours.';
  const counts = alerts.reduce((acc, a) => {
    acc[a.severity] = (acc[a.severity] || 0) + 1;
    return acc;
  }, {});
  const parts = [];
  if (counts.danger) parts.push(`${counts.danger} alerte(s) critique(s)`);
  if (counts.warning) parts.push(`${counts.warning} alerte(s) d'avertissement`);
  if (counts.info) parts.push(`${counts.info} information(s)`);
  return `Mauvaises conditions détectées : ${parts.join(', ')}.`;
}

module.exports = { computeAlerts, summarizeAlerts, formatFrenchDate };
