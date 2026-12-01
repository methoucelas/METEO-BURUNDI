'use strict';

/**
 * Service de gestion des utilisateurs (administrateur).
 */

const ApiError = require('../utils/ApiError');
const bcrypt = require('bcryptjs');
const userModel = require('../models/userModel');
const { publicUser } = require('./authService');

const ROLES = ['user', 'admin'];
const STATUSES = ['active', 'inactive', 'suspended'];

/** Liste paginee des utilisateurs. */
async function listUsers(filters) {
  const items = await userModel.findAll(filters);
  const total = await userModel.count(filters);
  return { items: items.map(publicUser), total };
}

async function getUser(id) {
  const user = await userModel.findById(id);
  if (!user) throw ApiError.notFound('Utilisateur introuvable');
  return user;
}

/** Change le role d'un utilisateur. */
async function setRole(id, role) {
  await getUser(id);
  return userModel.updateRole(id, role);
}

/** Change le statut d'un utilisateur (active/inactive/suspended). */
async function setStatus(id, status) {
  await getUser(id);
  return userModel.updateStatus(id, status);
}

/** Reinitialise le mot de passe d'un utilisateur (action admin). */
async function resetPassword(id, newPassword) {
  await getUser(id);
  if (!newPassword || newPassword.length < 8) {
    throw ApiError.badRequest('Le mot de passe doit contenir au moins 8 caractères');
  }
  await userModel.updatePassword(id, await bcrypt.hash(newPassword, 10));
  return true;
}

/** Supprime un utilisateur (interdit de se supprimer soi-meme). */
async function deleteUser(id, currentUserId) {
  if (Number(id) === Number(currentUserId)) {
    throw ApiError.badRequest('Vous ne pouvez pas supprimer votre propre compte');
  }
  await getUser(id);
  return userModel.remove(id);
}

module.exports = { listUsers, getUser, setRole, setStatus, resetPassword, deleteUser, ROLES, STATUSES };
