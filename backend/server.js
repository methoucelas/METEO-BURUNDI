'use strict';

/**
 * Point d'entree du serveur METEO-BURUNDI.
 * Architecture modulaire : routes -> controllers -> services -> models.
 */

require('dotenv').config();

const express = require('express');
const cors = require('cors');

const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');
const routes = require('./routes');

const app = express();

// ---------- Global middlewares ----------
app.use(
  cors({
    origin: process.env.CORS_ORIGIN && process.env.CORS_ORIGIN !== '*' ? process.env.CORS_ORIGIN.split(',') : true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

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

app.use('/api', routes);

// ---------- Erreurs ----------
app.use(notFoundHandler);
app.use(errorHandler);

// ---------- Demarrage ----------
const PORT = Number(process.env.PORT) || 3000;

async function start() {
  try {
    const { testConnection } = require('./config/database');
    await testConnection();
    console.log('✅ Connexion MySQL établie');
  } catch (err) {
    console.warn('⚠️  MySQL inaccessible :', err.message);
    console.warn('   Le serveur démarre quand même (certaines routes seront indisponibles).');
  }

  app.listen(PORT, () => {
    console.log(`🚀 Serveur METEO-BURUNDI démarré sur http://localhost:${PORT}`);
  });
}

start();

module.exports = app;
