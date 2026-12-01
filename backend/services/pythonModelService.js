'use strict';

/**
 * Client HTTP du futur modele Python (machine learning).
 *
 * ⚠️ AUCUN MODELE N'EST FOURNI POUR L'INSTANT.
 * Ce client est pret : definissez PYTHON_MODEL_URL (ex: http://localhost:8000/analyze)
 * et il enverra les caracteristiques extraites des previsions.
 *
 * Contrat API attendu du service Python :
 *
 *   POST {PYTHON_MODEL_URL}
 *   Request  : {
 *     "features": { "total_rainfall_mm": 35.7, "avg_rain_probability": 91, ... },
 *     "daily":   [ { "date": "...", "rain_probability": 90, ... }, ... ],
 *     "locality": { "id": 1, "name": "...", "latitude": ..., "longitude": ... }
 *   }
 *   Response : {
 *     "model_name": "random-forest-v1",
 *     "analysis_result": "Texte d'analyse en français...",
 *     "rainfall_trend": "Tendance à la hausse...",
 *     "confidence_score": 87.5,          // optionnel, fourni PAR LE MODELE
 *     "high_risk_days": [ { "date": "...", "reason": "..." } ]
 *   }
 */

const axios = require('axios');
const config = require('../config/analysisConfig');

/**
 * Appelle le modele Python.
 * @param {{features: object, daily: Array<object>, locality: object}} payload
 * @returns {Promise<{model_name: string, analysis_result: string, rainfall_trend?: string,
 *                    confidence_score?: number|null, high_risk_days?: Array<object>}>}
 * @throws {Error} si le modele n'est pas configure ou injoignable
 */
async function callPythonModel(payload) {
  if (!config.python.url) {
    throw new Error('PYTHON_MODEL_URL non configuré');
  }

  const { data } = await axios.post(config.python.url, payload, {
    timeout: config.python.timeoutMs,
    headers: { 'Content-Type': 'application/json' },
  });

  if (!data || typeof data.analysis_result !== 'string') {
    throw new Error('Réponse invalide du modèle Python (analysis_result manquant)');
  }

  return {
    model_name: data.model_name || 'python-model',
    analysis_result: data.analysis_result,
    rainfall_trend: data.rainfall_trend || null,
    // Le score n'est accepte QUE s'il est fourni par le modele lui-meme.
    confidence_score:
      typeof data.confidence_score === 'number' ? data.confidence_score : null,
    high_risk_days: Array.isArray(data.high_risk_days) ? data.high_risk_days : null,
  };
}

/** Etat du modele Python (pour le diagnostic). */
function getStatus() {
  return {
    configured: Boolean(config.python.url),
    url: config.python.url || null,
    timeout_ms: config.python.timeoutMs,
    expected_contract: 'POST {features, daily, locality} → {model_name, analysis_result, confidence_score?}',
  };
}

module.exports = { callPythonModel, getStatus };
