'use strict';

/**
 * Routes des alertes meteo (public).
 */

const express = require('express');
const alertController = require('../controllers/alertController');

const router = express.Router();

// Alertes de mauvaise meteo pour une localite
router.get('/locality/:localityId', alertController.getAlertsByLocality);

module.exports = router;
