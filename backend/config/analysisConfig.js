'use strict';

/**
 * Configuration du module d'analyse meteo.
 *
 * Deux moteurs (engines) coexistent :
 *  - "rule-based-v1" : analyse a SEUILS CONFIGURABLES (version 1, defaut).
 *      Ce n'est PAS un modele d'apprentissage. Aucun score de confiance
 *      n'est fabrique : confidence_score reste null.
 *  - "python-model"  : futur modele Python (ML) joignable via HTTP.
 *      Active uniquement si PYTHON_MODEL_URL est defini.
 *
 * En cas d'echec du modele Python, le systeme retombe sur rule-based-v1
 * et l'indique explicitement dans la reponse.
 */

const num = (value, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

module.exports = {
  /** Moteur par defaut. */
  defaultEngine: process.env.ANALYSIS_ENGINE || 'rule-based-v1',

  /** Type d'analyse stocke dans ai_analyses.analysis_type. */
  analysisType: 'rainfall_trend_7d',

  /** Moteur Python (futur). Null = non configure. */
  python: {
    url: process.env.PYTHON_MODEL_URL || null,
    timeoutMs: num(process.env.PYTHON_MODEL_TIMEOUT_MS, 8000),
  },

  /** Seuils configurables (surchargeables par variables d'environnement). */
  thresholds: {
    // Probabilite de pluie (en %)
    rainProbabilityHigh: num(process.env.THRESHOLD_RAIN_PROB_HIGH, 70),
    rainProbabilityMedium: num(process.env.THRESHOLD_RAIN_PROB_MEDIUM, 40),
    // Pluie attendue par jour (mm)
    heavyRainfall: num(process.env.THRESHOLD_HEAVY_RAINFALL, 10),
    moderateRainfall: num(process.env.THRESHOLD_MODERATE_RAINFALL, 5),
    dryDay: num(process.env.THRESHOLD_DRY_DAY, 0.2),
    // Variation de probabilite moyenne consideree comme tendance nette (%)
    trendSignificantDelta: num(process.env.THRESHOLD_TREND_DELTA, 15),
  },

  /** Mention legale affichee avec chaque analyse. */
  disclaimer:
    "Analyse produite par un service d'analyse à seuils configurables (moteur rule-based-v1). " +
    "Ce n'est pas un modèle d'intelligence artificielle entraîné et aucun score de confiance " +
    "scientifique n'est revendiqué. Les prévisions proviennent d'Open-Meteo.",
};
