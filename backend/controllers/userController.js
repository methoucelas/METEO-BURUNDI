'use strict';

/**
 * Controllers de gestion des utilisateurs (admin).
 */

const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/responseHelper');
const { requireString, requireEnum, requireNumber } = require('../utils/validator');
const userService = require('../services/userService');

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

module.exports = {
  getUsers,
  getUserById,
  updateUserRole,
  updateUserStatus,
  resetUserPassword,
  deleteUser,
};
