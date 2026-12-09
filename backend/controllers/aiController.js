'use strict';

/**
 * Controllers du module d'analyse meteo.
 */

const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/responseHelper');
const { requireNumber } = require('../utils/validator');
const analysisService = require('../services/analysisService');
const trendService = require('../services/trendService');

/** Genere (et enregistre) une analyse pour une localite. */
const generateAnalysis = asyncHandler(async (req, res) => {
  const localityId = requireNumber(req.params.localityId, 'localityId', {
    integer: true,
    min: 1,
  });

  const result = await analysisService.analyzeLocality(localityId, { persist: true });
  success(res, result, 'Analyse générée');
});

/** Historique des analyses d'une localite. */
const getAnalyses = asyncHandler(async (req, res) => {
  const localityId = requireNumber(req.params.localityId, 'localityId', {
    integer: true,
    min: 1,
  });
  const limit = req.query.limit
    ? requireNumber(req.query.limit, 'limit', { integer: true, min: 1, max: 50 })
    : 10;

  const result = await analysisService.getAnalyses(localityId, limit);
  success(res, result, 'Analyses récupérées', { total: result.analyses.length });
});

/** Etat de la configuration des moteurs d'analyse. */
const getStatus = asyncHandler(async (req, res) => {
  success(res, analysisService.getStatus(), 'Configuration des moteurs');
});

/** Tendance de la pluie sur 4 semaines + planning du mois (donnees reelles). */
const getRainTrend = asyncHandler(async (req, res) => {
  const localityId = requireNumber(req.params.localityId, 'localityId', {
    integer: true,
    min: 1,
  });

  const result = await trendService.getRainTrend(localityId);
  success(res, result, 'Tendance récupérée');
});

module.exports = { generateAnalysis, getAnalyses, getStatus, getRainTrend };
