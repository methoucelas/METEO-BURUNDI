'use strict';

/**
 * Routes du module d'analyse meteo.
 */

const express = require('express');
const aiController = require('../controllers/aiController');

const router = express.Router();

// Configuration des moteurs (diagnostic)
router.get('/status', aiController.getStatus);

// Generer une analyse pour une localite
router.post('/locality/:localityId', aiController.generateAnalysis);

// Historique des analyses d'une localite
router.get('/locality/:localityId', aiController.getAnalyses);

module.exports = router;
