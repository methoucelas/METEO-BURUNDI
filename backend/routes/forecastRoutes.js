'use strict';

/**
 * Routes des previsions 7 jours.
 */

const express = require('express');
const forecastController = require('../controllers/forecastController');

const router = express.Router();

// Previsions 7 jours d'une localite : GET /api/forecasts/locality/:localityId
router.get('/locality/:localityId', forecastController.getForecastByLocality);

module.exports = router;
