'use strict';

/**
 * Point d'entree du serveur METEO-BURUNDI.
 * Architecture modulaire : routes -> controllers -> services -> models.
 */

require('dotenv').config();

const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');

const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');
const {
  helmetMiddleware,
  globalLimiter,
  authLimiter,
  externalApiLimiter,
} = require('./middleware/securityMiddleware');
const { checkJwtSecret } = require('./utils/jwtSecret');
const routes = require('./routes');
const { testConnection, query } = require('./config/database');

const app = express();

app.disable('x-powered-by');

// ---------- Proxy inverse (nginx...) ----------
// 1 saut par defaut : rate-limit et logs voient la vraie IP client.
// TRUST_PROXY=false|true|<nombre>|<subnet> pour adapter au deploiement.
const tp = process.env.TRUST_PROXY;
app.set(
  'trust proxy',
  tp === undefined ? 1 : tp === 'false' ? false : tp === 'true' ? true : isNaN(Number(tp)) ? tp : Number(tp)
);

// ---------- Securite ----------
checkJwtSecret();
app.use(helmetMiddleware);
app.use(globalLimiter);

// ---------- Global middlewares ----------
// CORS : origines listees en production (secures par defaut) ; large en dev.
const corsList = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const corsIsWideOpen = corsList.length === 0 || (corsList.length === 1 && corsList[0] === '*');
if (process.env.NODE_ENV === 'production' && corsIsWideOpen) {
  console.warn(
    '⚠️  CORS : CORS_ORIGIN non restreint en production — aucune origine ' +
      'cross-origin autorisée. Définissez vos domaines dans .env ' +
      '(ex: https://meteo-burundi.bi).'
  );
}
app.use(
  cors({
    origin:
      corsIsWideOpen && process.env.NODE_ENV === 'production'
        ? false // prod sans liste : same-origin uniquement
        : corsIsWideOpen
          ? true // dev : tout autorise
          : corsList,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
// Express 5 : req.body reste undefined sans corps JSON valide — on garantit un objet
app.use((req, _res, next) => {
  if (req.body === undefined) req.body = {};
  next();
});

// Limitation stricte : authentification (anti brute force)
app.use('/api/auth', authLimiter);

// Limitation des zones consommatrice de services externes (Open-Meteo, LLM)
app.use('/api/weather', externalApiLimiter);
app.use('/api/forecasts', externalApiLimiter);
app.use('/api/analysis', externalApiLimiter);
app.use('/api/alerts', externalApiLimiter);
app.use('/api/notifications', externalApiLimiter);
app.use('/api/chat', externalApiLimiter);

// Journalisation simple des requetes en developpement
if (process.env.NODE_ENV !== 'production') {
  app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
    next();
  });
}

// ---------- Routes ----------
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'API METEO-BURUNDI',
    data: { version: '1.0.0', docs: '/api' },
  });
});

// ---------- Healthcheck (load balancer, monitoring, demarrage Docker) ----------
app.get('/api/health', async (req, res) => {
  let db = 'down';
  try {
    await Promise.race([
      testConnection(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 3000)),
    ]);
    db = 'up';
  } catch {
    db = 'down';
  }
  const ok = db === 'up';
  res.status(ok ? 200 : 503).json({
    success: ok,
    message: ok ? 'OK' : 'Base de donnees inaccessible',
    data: { status: ok ? 'ok' : 'degraded', db, uptime_s: Math.round(process.uptime()), version: '1.0.0' },
  });
});

// ---------- Fichiers statiques (photos de profil) ----------
const uploadsDir = path.join(__dirname, 'uploads', 'avatars');
fs.mkdirSync(uploadsDir, { recursive: true });
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api', routes);

// ---------- Erreurs ----------
app.use(notFoundHandler);
app.use(errorHandler);

// ---------- Demarrage ----------
const PORT = Number(process.env.PORT) || 3000;
const { pool } = require('./config/database');
const { startScheduler, stopScheduler } = require('./services/schedulerService');

async function start() {
  try {
    await testConnection();
    console.log('Connexion MySQL établie');

    // Migration legere : colonne photo (ignoree si elle existe deja)
    try {
      await query('ALTER TABLE users ADD COLUMN photo VARCHAR(255) NULL AFTER status');
      console.log('Colonne users.photo ajoutée');
    } catch (err) {
      if (err.code !== 'ER_DUP_COLUMN_NAME' && err.errno !== 1060) throw err;
    }
  } catch (err) {
    console.warn(' MySQL inaccessible :', err.message);
    console.warn('   Le serveur démarre quand même (certaines routes seront indisponibles).');
  }

  const server = app.listen(PORT, () => {
    console.log(`Serveur METEO-BURUNDI démarré sur http://localhost:${PORT}`);
    startScheduler();
  });

  // ---------- Arret propre (SIGINT/SIGTERM) : fin des taches de fond,
  // fermeture du serveur HTTP puis du pool MySQL. ----------
  let closing = false;
  const shutdown = (signal) => {
    if (closing) return;
    closing = true;
    console.log(`\n${signal} reçu — arrêt propre du serveur...`);
    stopScheduler();
    server.close(async () => {
      try {
        await pool.end();
        console.log('Pool MySQL fermé.');
      } catch {
        /* deja ferme */
      }
      console.log('Serveur arrêté.');
      process.exit(0);
    });
    // Filet de securite : si une connexion refuse de se terminer
    setTimeout(() => {
      console.error('Arrêt forcé (délai dépassé).');
      process.exit(1);
    }, 10000).unref();
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start();

module.exports = app;
