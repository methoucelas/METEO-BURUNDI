'use strict';

/**
 * Routes d'authentification et de profil.
 */

const express = require('express');
const authController = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Inscription (utilisateur simple uniquement)
router.post('/register', authController.register);

// Connexion
router.post('/login', authController.login);

// Profil de l'utilisateur connecte
router.get('/me', protect, authController.getMe);
router.put('/me', protect, authController.updateMe);

module.exports = router;
