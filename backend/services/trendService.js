'use strict';

/**
 * Tendance de la pluie sur 4 semaines + planning du mois.
 * Source : totaux journaliers Open-Meteo (34 jours passes + 7 jours prevus).
 * Aucune donnee fabriquee : tout est calcule a partir des relefs reels.
 */

const ApiError = require('../utils/ApiError');
const openMeteo = require('./openMeteoService');
const weatherService = require('./weatherService');

/** Seuil d'un jour pluvieux (mm) — meme regle que le frontend. */
const WET_MM = 0.2;

const MONTHS_FR = [
  'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
];

function sumRange(days, from, to) {
  let mm = 0;
  let wet = 0;
  let dry = 0;
  for (let i = from; i <= to && i < days.length; i++) {
    const d = days[i];
    if (!d) continue;
    mm += d.mm;
    if (d.mm > WET_MM) wet++;
    else dry++;
  }
  return { mm: Math.round(mm * 10) / 10, wet_days: wet, dry_days: dry };
}

/**
 * Tendance 4 semaines + planning du mois pour une localite.
 * @param {number} localityId
 * @returns {Promise<object>}
 */
async function getRainTrend(localityId) {
  const locality = await weatherService.loadLocality(localityId); // 404 si inexistante

  const payload = await openMeteo.fetchDaily({
    latitude: locality.latitude,
    longitude: locality.longitude,
    pastDays: 34,
    forecastDays: 7,
  });

  const daily = payload?.daily;
  if (!daily?.time?.length) {
    throw new ApiError(502, 'Aucune donnee journaliere disponible');
  }

  const today = new Date().toISOString().slice(0, 10);
  const days = daily.time.map((date, i) => ({
    date,
    mm: Number(daily.precipitation_sum?.[i]) || 0,
    future: date > today,
  }));

  // --- 4 semaines de 7 jours se terminant sur aujourd'hui ---
  const lastIdx = Math.max(0, days.length - 1 - days.filter((d) => d.future).length);
  const weekOf = (endOffset, label, startOffset = endOffset - 6) => {
    const to = lastIdx + endOffset;
    const from = Math.max(0, lastIdx + startOffset);
    const s = sumRange(days, from, to);
    return {
      label,
      start: days[from]?.date || null,
      end: days[to]?.date || null,
      ...s,
    };
  };

  const weeks = [
    weekOf(-21, 'Sem. 1'),
    weekOf(-14, 'Sem. 2'),
    weekOf(-7, 'Sem. 3'),
    weekOf(0, 'Sem. 4'),
  ];

  // --- Planning du mois en cours (releves passes + jours prevus du mois) ---
  const monthIdx = Number(today.slice(5, 7)) - 1;
  const inMonth = days.filter(
    (d) => Number(d.date.slice(5, 7)) - 1 === monthIdx
  );
  const wet = inMonth.filter((d) => d.mm > WET_MM).length;
  const month = {
    label: MONTHS_FR[monthIdx],
    wet_days: wet,
    dry_days: Math.max(0, inMonth.length - wet),
    days: inMonth.length,
    partial: inMonth.some((d) => d.future),
  };

  // --- Sens de la tendance (fin de periode vs debut) ---
  const delta = Math.round((weeks[3].mm - weeks[0].mm) * 10) / 10;
  const direction = delta > 5 ? 'up' : delta < -5 ? 'down' : 'stable';
  const trend = {
    direction,
    delta_mm: delta,
    text:
      direction === 'up'
        ? `La pluie augmente (+${delta} mm sur 4 semaines)`
        : direction === 'down'
          ? `La pluie diminue (${delta} mm sur 4 semaines)`
          : 'La pluie reste stable sur 4 semaines',
  };

  return {
    locality: {
      id: locality.id,
      name: locality.name,
      commune: locality.commune_name || null,
      province: locality.province_name || null,
    },
    weeks,
    month,
    trend,
    source: payload.source || 'Open-Meteo',
  };
}

module.exports = { getRainTrend };
