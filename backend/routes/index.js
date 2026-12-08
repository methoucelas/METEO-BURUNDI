'use strict';

/**
 * Routeur racine /api
 * Chaque module ajoute ici son routeur.
 */

const express = require('express');
const router = express.Router();

// ---------- Sante de l'API ----------
router.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'API METEO-BURUNDI',
    data: {
      modules: [
        'auth',
        'users',
        'favorites',
        'locations',
        'weather',
        'forecast',
        'analysis',
        'alerts',
        'notifications',
        'chat',
      ],
    },
  });
});

// Module authentification (register, login, profil)
router.use('/auth', require('./authRoutes'));

// Module 5 : gestion des utilisateurs (admin)
router.use('/users', require('./userRoutes'));

// Module 5 : localités favorites
router.use('/favorites', require('./favoriteRoutes'));

// Module 2 : geolocalisation (provinces, communes, localités)
router.use('/locations', require('./locationRoutes'));

// Module 3 : meteo actuelle et previsions
router.use('/weather', require('./weatherRoutes'));
router.use('/forecasts', require('./forecastRoutes'));

// Module 4 : analyse meteo (moteur a seuils + futur modele Python)
router.use('/analysis', require('./aiRoutes'));

// Module 7 : alertes meteo (mauvaises conditions, public)
router.use('/alerts', require('./alertRoutes'));

// Module 7 : notifications et abonnements (utilisateur connecte)
router.use('/notifications', require('./notificationRoutes'));

// Module 8 : chat (assistant local ou LLM)
router.use('/chat', require('./chatRoutes'));

// Module 9 : administration (statistiques + parametres)
router.use('/admin', require('./adminRoutes'));

module.exports = router;
