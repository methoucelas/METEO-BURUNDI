'use strict';

/**
 * Securite renforcee :
 *  - Helmet : en-tetes HTTP de protection (X-Frame, CSP, HSTS...)
 *  - Rate limiting : limitation de debit globale et par zone sensible
 *  - Verification du secret JWT en production
 *
 * Reponses 429 au format standardise de l'API.
 */

const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const { error } = require('../utils/responseHelper');

/** En-tetes de protection (CORS applicatif gere par cors). */
const helmetMiddleware = helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: false, // API JSON : CSP inutile, reglee par le frontend
});

function makeLimiter({ windowMs, max, message }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      error(res, 429, message);
    },
  });
}

/** Limite globale : protege l'API contre les abus generaux. */
const globalLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 500,
  message: 'Trop de requêtes, veuillez réessayer plus tard',
});

/** Limite stricte sur l'authentification (brute force). */
const authLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: 'Trop de tentatives de connexion, réessayez dans 15 minutes',
});

/** Limite sur les zones consommatrice de services externes. */
const externalApiLimiter = makeLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 60,
  message: 'Limite de débit atteinte sur ce service',
});

// Verification du secret JWT : voir utils/jwtSecret.js (bloquant en production).

module.exports = {
  helmetMiddleware,
  globalLimiter,
  authLimiter,
  externalApiLimiter,
};
