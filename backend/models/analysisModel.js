'use strict';

/**
 * Modele de persistance des analyses (table ai_analyses).
 */

const { query } = require('../config/database');

/**
 * Enregistre une analyse.
 * @param {{localityId: number, analysisType: string, analysisStart?: string|null,
 *          analysisEnd?: string|null, rainfallTrend?: string|null,
 *          analysisResult: string, modelName: string|null,
 *          confidenceScore?: number|null}} params
 */
async function saveAnalysis({
  localityId,
  analysisType,
  analysisStart = null,
  analysisEnd = null,
  rainfallTrend = null,
  analysisResult,
  modelName = null,
  confidenceScore = null,
}) {
  const result = await query(
    `INSERT INTO ai_analyses
       (locality_id, analysis_type, analysis_start, analysis_end,
        rainfall_trend, analysis_result, model_name, confidence_score)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      localityId,
      analysisType,
      analysisStart,
      analysisEnd,
      rainfallTrend,
      analysisResult,
      modelName,
      confidenceScore,
    ]
  );
  return result.insertId;
}

/**
 * Dernieres analyses d'une localite.
 * @param {number} localityId
 * @param {number} [limit]
 */
async function getAnalyses(localityId, limit = 10) {
  return query(
    `SELECT id, locality_id, analysis_type, analysis_start, analysis_end,
            rainfall_trend, analysis_result, model_name, confidence_score, created_at
     FROM ai_analyses
     WHERE locality_id = ?
     ORDER BY created_at DESC
     LIMIT ?`,
    [localityId, Number(limit)]
  );
}

module.exports = { saveAnalysis, getAnalyses };
