'use strict';

/**
 * Routes d'authentification et de profil.
 */

const express = require('express');
const authController = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');

const router = express.Router();

// Inscription (utilisateur simple uniquement)
router.post('/register', authController.register);

// Connexion
router.post('/login', authController.login);

// Profil de l'utilisateur connecte
router.get('/me', protect, authController.getMe);
router.put('/me', protect, authController.updateMe);

// Suppression du compte (desactivation apres verification du mot de passe)
router.delete('/me', protect, authController.deleteMe);

// Photo de profil (stockee en base + fichier dans /uploads/avatars)
router.post('/me/photo', protect, upload.single('photo'), authController.uploadPhoto);
router.delete('/me/photo', protect, authController.deletePhoto);

module.exports = router;
