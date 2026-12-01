'use strict';

/**
 * Routes des localités favorites (utilisateur connecte).
 */

const express = require('express');
const favoriteController = require('../controllers/favoriteController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', favoriteController.getFavorites);
router.post('/:localityId', favoriteController.addFavorite);
router.delete('/:localityId', favoriteController.removeFavorite);

module.exports = router;
