'use strict';

/**
 * Moteur d'analyse rule-based v1.
 *
 * ⚠️ Ceci est un service d'analyse a SEUILS, pas un modele d'apprentissage.
 * Il produit des explications en francais a partir des previsions 7 jours,
 * avec des seuils configurables (config/analysisConfig.js).
 *
 * Sortie utilisee par analysisService et envoyable a un futur modele Python
 * comme jeu de caracteristiques (features).
 */

const config = require('../../config/analysisConfig');

/**
 * Caracteristiques (features) extraites des previsions.
 * Utilisees par ce moteur ET par le futur modele Python.
 * @param {Array<object>} forecast
 */
function extractFeatures(forecast) {
  const t = config.thresholds;
  const days = forecast.map((f) => ({
    date: f.date,
    rain_probability: Number(f.rain_probability) || 0,
    expected_rainfall: Number(f.expected_rainfall) || 0,
    temperature_min: f.temperature_min,
    temperature_max: f.temperature_max,
    weather_label: f.weather_label,
    wind_speed: f.wind_speed,
  }));

  const totalRainfall = days.reduce((sum, d) => sum + d.expected_rainfall, 0);
  const avgProbability =
    days.length > 0
      ? Math.round(days.reduce((sum, d) => sum + d.rain_probability, 0) / days.length)
      : 0;

  const wettestDay = days.reduce(
    (max, d) => (d.expected_rainfall > max.expected_rainfall ? d : max),
    days[0] || {}
  );

  const rainyDays = days.filter((d) => d.expected_rainfall >= t.moderateRainfall);
  const highRiskDays = days.filter(
    (d) => d.rain_probability >= t.rainProbabilityHigh || d.expected_rainfall >= t.heavyRainfall
  );
  const dryDays = days.filter((d) => d.expected_rainfall <= t.dryDay);

  // Tendance : moyenne des 1res moitié vs 2e moitié de la période
  const half = Math.floor(days.length / 2);
  const avg = (arr) =>
    arr.length ? arr.reduce((s, d) => s + d.rain_probability, 0) / arr.length : 0;
  const avgRain = (arr) =>
    arr.length ? arr.reduce((s, d) => s + d.expected_rainfall, 0) / arr.length : 0;

  const firstHalf = days.slice(0, half);
  const secondHalf = days.slice(half);

  const deltaProbability = avg(secondHalf) - avg(firstHalf);
  const deltaRainfall = avgRain(secondHalf) - avgRain(firstHalf);

  let trend = 'stable';
  if (deltaProbability >= t.trendSignificantDelta || deltaRainfall >= 1) trend = 'hausse';
  else if (deltaProbability <= -t.trendSignificantDelta || deltaRainfall <= -1) trend = 'baisse';

  return {
    days,
    totalRainfall: Math.round(totalRainfall * 10) / 10,
    avgProbability,
    wettestDay: wettestDay.date ? wettestDay : null,
    rainyDays,
    highRiskDays,
    dryDays,
    trend,
    deltaProbability: Math.round(deltaProbability),
    temperatureMin: Math.min(...days.map((d) => d.temperature_min).filter(Number.isFinite)),
    temperatureMax: Math.max(...days.map((d) => d.temperature_max).filter(Number.isFinite)),
  };
}

/** Formate une date ISO (AAAA-MM-JJ) en francais lisible. */
function formatFrenchDate(isoDate) {
  if (!isoDate) return '';
  const days = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const months = [
    'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
    'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
  ];
  // Supporte les chaines ISO et les objets Date (retours MySQL)
  const d =
    isoDate instanceof Date ? isoDate : new Date(`${String(isoDate).slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return String(isoDate);
  return `${days[d.getUTCDay()]} ${d.getUTCDate()} ${months[d.getUTCMonth()]}`;
}

/**
 * Genere l'analyse textuelle en francais.
 * @param {Array<object>} forecast - previsions 7 jours
 * @param {{localityName?: string, communeName?: string, provinceName?: string}} [context]
 */
function analyze(forecast, context = {}) {
  const t = config.thresholds;
  const f = extractFeatures(forecast);

  const place = context.localityName
    ? `${context.localityName}${context.communeName ? ` (${context.communeName}, ${context.provinceName || ''})` : ''}`
    : 'la zone';

  // ---------- Jours a risque ----------
  const highRisk = f.highRiskDays.map((d) => {
    const reasons = [];
    if (d.rain_probability >= t.rainProbabilityHigh) {
      reasons.push(`probabilité de pluie élevée (${d.rain_probability} %)`);
    }
    if (d.expected_rainfall >= t.heavyRainfall) {
      reasons.push(`pluie importante attendue (${d.expected_rainfall} mm)`);
    } else if (d.expected_rainfall >= t.moderateRainfall) {
      reasons.push(`pluie modérée attendue (${d.expected_rainfall} mm)`);
    }
    return { date: d.date, date_fr: formatFrenchDate(d.date), reasons };
  });

  const dryDays = f.dryDays.map((d) => ({ date: d.date, date_fr: formatFrenchDate(d.date) }));

  // ---------- Evaluation jour par jour ----------
  const dailyAssessments = f.days.map((d) => {
    let level;
    let explanation;
    if (d.rain_probability >= t.rainProbabilityHigh || d.expected_rainfall >= t.heavyRainfall) {
      level = 'élevé';
      explanation = `Pluie probable : ${d.rain_probability} % de probabilité, ${d.expected_rainfall} mm attendus.`;
    } else if (
      d.rain_probability >= t.rainProbabilityMedium ||
      d.expected_rainfall >= t.moderateRainfall
    ) {
      level = 'modéré';
      explanation = `Risque de pluie modéré : ${d.rain_probability} % de probabilité, ${d.expected_rainfall} mm attendus.`;
    } else if (d.expected_rainfall <= t.dryDay) {
      level = 'faible';
      explanation = `Conditions généralement sèches (${d.expected_rainfall} mm seulement).`;
    } else {
      level = 'faible';
      explanation = `Pluie faible possible : ${d.rain_probability} % de probabilité, ${d.expected_rainfall} mm attendus.`;
    }
    return {
      date: d.date,
      date_fr: formatFrenchDate(d.date),
      level,
      explanation,
      temperature_min: d.temperature_min,
      temperature_max: d.temperature_max,
      weather_label: d.weather_label,
    };
  });

  // ---------- Resumes ----------
  const trendSentence =
    f.trend === 'hausse'
      ? `La probabilité de pluie tend à augmenter en fin de période (+${f.deltaProbability} points).`
      : f.trend === 'baisse'
        ? `La probabilité de pluie tend à diminuer en fin de période (${f.deltaProbability} points).`
        : 'Les conditions de pluie restent globalement stables sur la période.';

  const summary =
    `Sur les ${f.days.length} jours à venir, ${place} cumule environ ${f.totalRainfall} mm de pluie ` +
    `avec une probabilité moyenne de ${f.avgProbability} %. ` +
    (f.highRiskDays.length
      ? `${f.highRiskDays.length} jour(s) présentent un risque élevé de pluie. `
      : 'Aucun jour à risque élevé n\'est identifié. ') +
    (f.wettestDay
      ? `Le jour le plus humide est ${formatFrenchDate(f.wettestDay.date)} (${f.wettestDay.expected_rainfall} mm). `
      : '') +
    trendSentence;

  const rainfallTrend =
    f.trend === 'hausse'
      ? 'Tendance à la hausse des précipitations'
      : f.trend === 'baisse'
        ? 'Tendance à la baisse des précipitations'
        : 'Précipitations stables';

  // ---------- Recommandations ----------
  const recommendations = [];
  if (f.highRiskDays.length) {
    recommendations.push(
      `Prévoir un parapluie notamment ${f.highRiskDays.map((d) => formatFrenchDate(d.date)).join(', ')}.`
    );
  }
  if (f.totalRainfall >= t.heavyRainfall * 3) {
    recommendations.push('Cumul de pluie élevé sur la période : restez prudent sur les routes et les zones basses.');
  }
  if (f.temperatureMax >= 32) {
    recommendations.push('Températures élevées en journée : hydratez-vous régulièrement.');
  }
  if (f.temperatureMin <= 12) {
    recommendations.push('Nuit fraîche : prévoyez une couche chaude.');
  }
  if (!recommendations.length) {
    recommendations.push('Conditions plutôt calmes : aucune précaution particulière nécessaire.');
  }

  return {
    summary,
    rainfall_trend: rainfallTrend,
    trend: f.trend,
    high_risk_days: highRisk,
    dry_days: dryDays,
    daily_assessments: dailyAssessments,
    recommendations,
    metrics: {
      period_days: f.days.length,
      total_rainfall_mm: f.totalRainfall,
      avg_rain_probability: f.avgProbability,
      wettest_day: f.wettestDay
        ? { date: f.wettestDay.date, rainfall_mm: f.wettestDay.expected_rainfall }
        : null,
      rainy_days_count: f.rainyDays.length,
      high_risk_days_count: f.highRiskDays.length,
      dry_days_count: f.dryDays.length,
      temperature_min: Number.isFinite(f.temperatureMin) ? f.temperatureMin : null,
      temperature_max: Number.isFinite(f.temperatureMax) ? f.temperatureMax : null,
      trend_delta_probability: f.deltaProbability,
    },
    features: f.days, // exportables vers le futur modele Python
  };
}

module.exports = { analyze, extractFeatures, formatFrenchDate };
