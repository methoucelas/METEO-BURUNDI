'use strict';

/**
 * Test du repli automatique : ANALYSIS_ENGINE=python-model avec une URL
 * invalide → le service doit retomber sur rule-based-v1 et signaler le repli.
 *
 * Usage : node scripts/testPythonFallback.js
 */

require('dotenv').config();

// Doit etre defini AVANT le chargement du service
process.env.ANALYSIS_ENGINE = 'python-model';
process.env.PYTHON_MODEL_URL = 'http://localhost:9/analyze'; // port inexistant

const analysisService = require('../services/analysisService');

(async () => {
  try {
    const result = await analysisService.analyzeLocality(36, { persist: false });

    console.log('engine          :', result.engine);
    console.log('model_name      :', result.model_name);
    console.log('confidence_score:', result.confidence_score);
    console.log('fallback_note   :', result.fallback_note);
    console.log('summary         :', result.analysis.summary.slice(0, 120) + '...');

    const ok =
      result.engine === 'rule-based-v1' &&
      result.confidence_score === null &&
      typeof result.fallback_note === 'string';

    console.log(ok ? '\n✅ Repli automatique fonctionnel' : '\n❌ Comportement inattendu');
    process.exit(ok ? 0 : 1);
  } catch (err) {
    console.error('❌ Erreur :', err.message);
    process.exit(1);
  }
})();
