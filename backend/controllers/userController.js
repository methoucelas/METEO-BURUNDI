'use strict';

/**
 * Controllers de gestion des utilisateurs (admin).
 */

const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/responseHelper');
const { requireString, requireEnum, requireNumber } = require('../utils/validator');
const ApiError = require('../utils/ApiError');
const userService = require('../services/userService');
const authService = require('../services/authService');

const getUsers = asyncHandler(async (req, res) => {
  const filters = {};
  if (req.query.q) filters.search = String(req.query.q).trim();
  if (req.query.role) filters.role = requireEnum(req.query.role, 'role', userService.ROLES);
  if (req.query.status) {
    filters.status = requireEnum(req.query.status, 'status', userService.STATUSES);
  }
  filters.limit = req.query.limit
    ? requireNumber(req.query.limit, 'limit', { integer: true, min: 1, max: 100 })
    : 25;
  filters.offset = req.query.offset
    ? requireNumber(req.query.offset, 'offset', { integer: true, min: 0 })
    : 0;

  const { items, total } = await userService.listUsers(filters);
  success(res, items, 'Utilisateurs récupérés', { total, limit: filters.limit, offset: filters.offset });
});

const getUserById = asyncHandler(async (req, res) => {
  const id = requireNumber(req.params.id, 'id', { integer: true, min: 1 });
  const user = await userService.getUser(id);
  success(res, user, 'Utilisateur récupéré');
});

const createUser = asyncHandler(async (req, res) => {
  const full_name = requireString(req.body.full_name, 'full_name', { min: 3, max: 150 });
  const email = requireString(req.body.email, 'email', { max: 150 }).toLowerCase();
  const password = requireString(req.body.password, 'password', { max: 255 });
  const role =
    req.body.role !== undefined ? requireEnum(req.body.role, 'role', userService.ROLES) : 'user';
  const status =
    req.body.status !== undefined
      ? requireEnum(req.body.status, 'status', userService.STATUSES)
      : 'active';

  const user = await userService.createUser({ fullName: full_name, email, password, role, status });
  success(res, user, 'Utilisateur créé', undefined, 201);
});

const updateUser = asyncHandler(async (req, res) => {
  const id = requireNumber(req.params.id, 'id', { integer: true, min: 1 });

  const updates = {};
  if (req.body.full_name !== undefined) {
    updates.fullName = requireString(req.body.full_name, 'full_name', { min: 3, max: 150 });
  }
  if (req.body.email !== undefined) {
    updates.email = requireString(req.body.email, 'email', { max: 150 }).toLowerCase();
  }
  if (req.body.role !== undefined) {
    updates.role = requireEnum(req.body.role, 'role', userService.ROLES);
  }
  if (req.body.status !== undefined) {
    updates.status = requireEnum(req.body.status, 'status', userService.STATUSES);
  }
  if (req.body.password !== undefined) {
    updates.password = requireString(req.body.password, 'password', { max: 255 });
  }

  if (!Object.keys(updates).length) {
    throw ApiError.badRequest('Aucune mise à jour fournie');
  }

  const user = await userService.updateUser(id, updates, req.user.id);
  success(res, user, 'Utilisateur mis à jour');
});

const updateUserRole = asyncHandler(async (req, res) => {
  const id = requireNumber(req.params.id, 'id', { integer: true, min: 1 });
  const role = requireEnum(req.body.role, 'role', userService.ROLES);

  const user = await userService.setRole(id, role);
  success(res, user, 'Rôle mis à jour');
});

const updateUserStatus = asyncHandler(async (req, res) => {
  const id = requireNumber(req.params.id, 'id', { integer: true, min: 1 });
  const status = requireEnum(req.body.status, 'status', userService.STATUSES);

  const user = await userService.setStatus(id, status);
  success(res, user, 'Statut mis à jour');
});

const resetUserPassword = asyncHandler(async (req, res) => {
  const id = requireNumber(req.params.id, 'id', { integer: true, min: 1 });
  const newPassword = requireString(req.body.new_password, 'new_password', { max: 255 });

  await userService.resetPassword(id, newPassword);
  success(res, null, 'Mot de passe réinitialisé');
});

const deleteUser = asyncHandler(async (req, res) => {
  const id = requireNumber(req.params.id, 'id', { integer: true, min: 1 });
  await userService.deleteUser(id, req.user.id);
  success(res, null, 'Utilisateur supprimé');
});

/** Photo de profil d'un utilisateur (admin) — fichier déjà validé par multer. */
const uploadUserPhoto = asyncHandler(async (req, res) => {
  const id = requireNumber(req.params.id, 'id', { integer: true, min: 1 });
  if (!req.file) throw ApiError.badRequest('Aucun fichier reçu (champ « photo » attendu)');

  const user = await authService.setPhoto(id, req.file.filename);
  success(res, user, 'Photo de profil mise à jour');
});

/** Suppression de la photo de profil d'un utilisateur (admin). */
const deleteUserPhoto = asyncHandler(async (req, res) => {
  const id = requireNumber(req.params.id, 'id', { integer: true, min: 1 });
  const user = await authService.removePhoto(id);
  success(res, user, 'Photo de profil supprimée');
});

module.exports = {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  updateUserRole,
  updateUserStatus,
  resetUserPassword,
  deleteUser,
  uploadUserPhoto,
  deleteUserPhoto,
};
