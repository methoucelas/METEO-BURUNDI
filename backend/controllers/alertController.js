'use strict';

/**
 * Controllers des alertes meteo (public).
 */

const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/responseHelper');
const { requireNumber } = require('../utils/validator');
const weatherService = require('../services/weatherService');
const alertService = require('../services/alertService');

/**
 * Alertes meteo en direct pour une localite (mauvaises conditions).
 * GET /api/alerts/locality/:localityId
 */
const getAlertsByLocality = asyncHandler(async (req, res) => {
  const localityId = requireNumber(req.params.localityId, 'localityId', {
    integer: true,
    min: 1,
  });

  const weather = await weatherService.getWeatherByLocality(localityId);
  const alerts = alertService.computeAlerts(weather);

  success(res, {
    locality: weather.locality,
    alerts,
    summary: alertService.summarizeAlerts(alerts),
    checked_at: new Date().toISOString(),
  }, 'Alertes récupérées', { total: alerts.length });
});

module.exports = { getAlertsByLocality };
