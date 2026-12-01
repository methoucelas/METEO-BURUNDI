'use strict';

/**
 * Routes de gestion des utilisateurs — ADMIN UNIQUEMENT.
 */

const express = require('express');
const userController = require('../controllers/userController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, adminOnly);

router.get('/', userController.getUsers);
router.get('/:id', userController.getUserById);
router.put('/:id/role', userController.updateUserRole);
router.put('/:id/status', userController.updateUserStatus);
router.put('/:id/password', userController.resetUserPassword);
router.delete('/:id', userController.deleteUser);

module.exports = router;
