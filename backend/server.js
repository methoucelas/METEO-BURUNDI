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

const app = express();

app.disable('x-powered-by');

// ---------- Securite ----------
checkJwtSecret();
app.use(helmetMiddleware);
app.use(globalLimiter);

// ---------- Global middlewares ----------
app.use(
  cors({
    origin: process.env.CORS_ORIGIN && process.env.CORS_ORIGIN !== '*' ? process.env.CORS_ORIGIN.split(',') : true,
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

async function start() {
  try {
    const { testConnection, query } = require('./config/database');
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

  app.listen(PORT, () => {
    console.log(`Serveur METEO-BURUNDI démarré sur http://localhost:${PORT}`);
  });
}

start();

module.exports = app;
