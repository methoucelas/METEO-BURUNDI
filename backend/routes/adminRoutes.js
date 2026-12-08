'use strict';

/**
 * Routes administrateur : statistiques et parametres.
 * Reserves aux comptes avec le role admin (JWT + adminOnly).
 */

const express = require('express');
const adminController = require('../controllers/adminController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, adminOnly);

router.get('/stats', adminController.getStats);
router.get('/settings', adminController.getSettings);
router.put('/settings', adminController.updateSettings);

module.exports = router;
