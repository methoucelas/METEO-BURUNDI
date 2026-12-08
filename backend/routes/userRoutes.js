'use strict';

/**
 * Routes de gestion des utilisateurs — ADMIN UNIQUEMENT.
 */

const express = require('express');
const userController = require('../controllers/userController');
const { protect, adminOnly } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(protect, adminOnly);

router.get('/', userController.getUsers);
router.get('/:id', userController.getUserById);
router.post('/', userController.createUser);
router.put('/:id', userController.updateUser);
router.put('/:id/role', userController.updateUserRole);
router.put('/:id/status', userController.updateUserStatus);
router.put('/:id/password', userController.resetUserPassword);
router.delete('/:id', userController.deleteUser);

// Photo de profil (création ou modification d'un utilisateur)
router.post('/:id/photo', upload.single('photo'), userController.uploadUserPhoto);
router.delete('/:id/photo', userController.deleteUserPhoto);

module.exports = router;
