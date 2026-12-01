'use strict';

/**
 * Controller des previsions 7 jours.
 */

const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/responseHelper');
const { requireNumber } = require('../utils/validator');
const weatherService = require('../services/weatherService');

const getForecastByLocality = asyncHandler(async (req, res) => {
  const localityId = requireNumber(req.params.localityId, 'localityId', {
    integer: true,
    min: 1,
  });

  const data = await weatherService.getForecastByLocality(localityId);
  success(res, data, 'Prévisions 7 jours récupérées');
});

module.exports = { getForecastByLocality };
