'use strict';

/**
 * Service d'analyse meteo (module AI).
 *
 * Objectif : analyser les previsions 7 jours et fournir des explications
 * COMPREHENSIBLES EN FRANCAIS sur les tendances de pluie.
 *
 * Architecture a moteurs interchangeables :
 *   1. rule-based-v1 (defaut) : analyse a seuils configurables.
 *      ➜ Ce n'est PAS un modele d'IA entraîné. Aucun score de confiance
 *        n'est fabrique : confidence_score = null.
 *   2. python-model : futur modele ML en Python, appele via HTTP si
 *      PYTHON_MODEL_URL est configure. Le score de confiance n'est accepte
 *      que s'il est fourni par le modele lui-meme.
 *
 * En cas d'echec du modele Python, repli automatique sur rule-based-v1,
 * signale explicitement dans la reponse.
 */

const ApiError = require('../utils/ApiError');
const config = require('../config/analysisConfig');
const ruleBasedEngine = require('./analysisEngines/ruleBasedEngine');
const pythonModelService = require('./pythonModelService');
const weatherService = require('./weatherService');
const analysisModel = require('../models/analysisModel');

/**
 * Genere une analyse pour une localite (previsions 7 jours en temps reel).
 * @param {number} localityId
 * @param {{persist?: boolean}} [options]
 */
async function analyzeLocality(localityId, options = {}) {
  const { persist = true } = options;

  // 1. Localite + previsions reelles
  const weather = await weatherService.getWeatherByLocality(localityId);
  const forecast = weather.forecast || [];

  if (forecast.length < 2) {
    throw ApiError.badRequest('Prévisions insuffisantes pour réaliser une analyse');
  }

  const context = {
    localityName: weather.locality.name,
    communeName: weather.locality.commune,
    provinceName: weather.locality.province,
  };

  // 2. Caracteristiques communes (utilisees par les deux moteurs)
  const features = ruleBasedEngine.extractFeatures(forecast);

  let engine = 'rule-based-v1';
  let analysis;
  let modelName = 'rule-based-thresholds-v1';
  let confidenceScore = null; // ⚠️ jamais fabrique pour un moteur a seuils
  let fallbackNote = null;

  // 3. Essai du modele Python si configure
  if (config.defaultEngine === 'python-model' && config.python.url) {
    try {
      const pyResult = await pythonModelService.callPythonModel({
        features: {
          total_rainfall_mm: features.totalRainfall,
          avg_rain_probability: features.avgProbability,
          high_risk_days_count: features.highRiskDays.length,
          rainy_days_count: features.rainyDays.length,
          trend_delta_probability: features.deltaProbability,
          temperature_min: features.temperatureMin,
          temperature_max: features.temperatureMax,
        },
        daily: forecast,
        locality: {
          id: weather.locality.id,
          name: weather.locality.name,
          latitude: weather.locality.latitude,
          longitude: weather.locality.longitude,
        },
      });

      engine = 'python-model';
      modelName = pyResult.model_name;
      confidenceScore = pyResult.confidence_score; // null si le modele n'en fournit pas

      // Le moteur a seuils fournit la structure detaillee ; le modele
      // Python fournit le texte d'analyse principal.
      const ruleResult = ruleBasedEngine.analyze(forecast, context);
      analysis = {
        ...ruleResult,
        summary: pyResult.analysis_result,
        rainfall_trend: pyResult.rainfall_trend || ruleResult.rainfall_trend,
        model_high_risk_days: pyResult.high_risk_days,
      };
    } catch (err) {
      fallbackNote = `Modèle Python indisponible (${err.message}) — repli sur le moteur rule-based-v1.`;
      console.warn('[Analysis]', fallbackNote);
    }
  }

  // 4. Moteur a seuils (defaut ou repli)
  if (engine === 'rule-based-v1') {
    analysis = ruleBasedEngine.analyze(forecast, context);
  }

  // 5. Persistance (best effort)
  let persistedId = null;
  if (persist) {
    try {
      const dates = forecast.map((f) => f.date);
      persistedId = await analysisModel.saveAnalysis({
        localityId: weather.locality.id,
        analysisType: config.analysisType,
        analysisStart: dates[0] || null,
        analysisEnd: dates[dates.length - 1] || null,
        rainfallTrend: analysis.rainfall_trend,
        analysisResult: JSON.stringify(analysis),
        modelName,
        confidenceScore,
      });
    } catch (err) {
      console.warn('[Analysis] Persistance échouée :', err.message);
    }
  }

  return {
    locality: weather.locality,
    engine,
    model_name: modelName,
    // Toujours null pour rule-based-v1 : aucun modele entraîné = pas de score.
    confidence_score: confidenceScore,
    analysis_type: config.analysisType,
    disclaimer: config.disclaimer,
    fallback_note: fallbackNote,
    forecast_period: {
      start: forecast[0]?.date || null,
      end: forecast[forecast.length - 1]?.date || null,
    },
    analysis,
    persisted_id: persistedId,
    generated_at: new Date().toISOString(),
  };
}

/**
 * Historique des analyses d'une localite (depuis la base).
 * @param {number} localityId
 * @param {number} [limit]
 */
async function getAnalyses(localityId, limit = 10) {
  const locality = await weatherService.loadLocality(localityId);
  const rows = await analysisModel.getAnalyses(locality.id, limit);

  const analyses = rows.map((row) => {
    let parsed;
    try {
      parsed = JSON.parse(row.analysis_result);
    } catch {
      parsed = { summary: row.analysis_result };
    }
    return {
      id: row.id,
      analysis_type: row.analysis_type,
      analysis_start: row.analysis_start,
      analysis_end: row.analysis_end,
      model_name: row.model_name,
      confidence_score: row.confidence_score,
      created_at: row.created_at,
      analysis: parsed,
    };
  });

  return { locality, analyses };
}

/** Etat des moteurs d'analyse (diagnostic). */
function getStatus() {
  return {
    default_engine: config.defaultEngine,
    analysis_type: config.analysisType,
    thresholds: config.thresholds,
    python_model: pythonModelService.getStatus(),
    disclaimer: config.disclaimer,
  };
}

module.exports = { analyzeLocality, getAnalyses, getStatus };
