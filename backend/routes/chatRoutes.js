'use strict';

/**
 * Routes du chat.
 * POST /api/chat est public (optionnel : connecte = utilise ses favoris).
 */

const express = require('express');
const chatController = require('../controllers/chatController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/status', chatController.getStatus);

// Authentification optionnelle : si connecte, l'assistant utilise
// automatiquement la premiere localite favorite de l'utilisateur.
router.post('/', (req, res, next) => {
  if (req.headers.authorization) return protect(req, res, next);
  next();
}, chatController.send);

module.exports = router;
