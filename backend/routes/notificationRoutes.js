'use strict';

/**
 * Routes des notifications (utilisateur connecte).
 */

const express = require('express');
const notificationController = require('../controllers/notificationController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

// Abonnements aux alertes
router.get('/subscriptions', notificationController.getSubscriptions);
router.post('/subscribe/:localityId', notificationController.subscribe);
router.delete('/subscribe/:localityId', notificationController.unsubscribe);

// Notifications
router.get('/', notificationController.getNotifications);
router.post('/scan', notificationController.scan);
router.post('/:id/read', notificationController.markAsRead);
router.post('/read-all', notificationController.markAllAsRead);

module.exports = router;
