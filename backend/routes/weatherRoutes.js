'use strict';

/**
 * Routes meteo (temps reel Open-Meteo).
 * Lecture publique : aucune authentification requise.
 */

const express = require('express');
const weatherController = require('../controllers/weatherController');

const router = express.Router();

// Meteo actuelle pour des coordonnees : GET /api/weather/current?latitude=&longitude=
router.get('/current', weatherController.getCurrentByCoordinates);

// Meteo complete (actuel + horaire + 7 jours) pour des coordonnees
router.get('/coordinates', weatherController.getWeatherByCoordinates);

// Meteo complete pour une localite du Burundi (recommande)
router.get('/locality/:localityId', weatherController.getWeatherByLocality);

// Historique des observations en base
router.get('/observations/:localityId', weatherController.getObservations);

module.exports = router;
