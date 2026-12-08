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

/** Cree un compte utilisateur (action administrateur). */
async function createUser({ fullName, email, password, role, status }) {
  const existing = await userModel.findByEmail(email);
  if (existing) {
    throw ApiError.conflict('Un compte existe déjà avec cet email');
  }
  if (!password || password.length < 8) {
    throw ApiError.badRequest('Le mot de passe doit contenir au moins 8 caractères');
  }
  const hashed = await bcrypt.hash(password, 10);
  const user = await userModel.create({ fullName, email, password: hashed, role, status });
  return publicUser(user);
}

/** Supprime un utilisateur (interdit de se supprimer soi-meme). */
async function deleteUser(id, currentUserId) {
  if (Number(id) === Number(currentUserId)) {
    throw ApiError.badRequest('Vous ne pouvez pas supprimer votre propre compte');
  }
  await getUser(id);
  return userModel.remove(id);
}

/**
 * Met a jour un profil utilisateur (action administrateur).
 * Champs optionnels : fullName, email, role, status, password.
 * Protections : impossible de se modifier son propre role/statut
 * (anti-verrouillage), email unique.
 */
async function updateUser(id, updates, currentUserId) {
  const user = await getUser(id); // 404 si absent
  const isSelf = Number(id) === Number(currentUserId);

  if (isSelf && updates.role !== undefined && updates.role !== user.role) {
    throw ApiError.badRequest('Vous ne pouvez pas modifier votre propre rôle');
  }
  if (isSelf && updates.status !== undefined && updates.status !== user.status) {
    throw ApiError.badRequest('Vous ne pouvez pas modifier votre propre statut');
  }

  if (updates.email !== undefined && updates.email !== user.email) {
    const existing = await userModel.findByEmail(updates.email);
    if (existing && Number(existing.id) !== Number(id)) {
      throw ApiError.conflict('Un compte existe déjà avec cet email');
    }
    await userModel.updateEmail(id, updates.email);
  }
  if (updates.fullName !== undefined) {
    await userModel.updateProfile(id, { fullName: updates.fullName });
  }
  if (updates.role !== undefined) await userModel.updateRole(id, updates.role);
  if (updates.status !== undefined) await userModel.updateStatus(id, updates.status);
  if (updates.password !== undefined) {
    if (updates.password.length < 8) {
      throw ApiError.badRequest('Le mot de passe doit contenir au moins 8 caractères');
    }
    await userModel.updatePassword(id, await bcrypt.hash(updates.password, 10));
  }

  return userModel.findById(id);
}

module.exports = {
  listUsers,
  getUser,
  createUser,
  updateUser,
  setRole,
  setStatus,
  resetPassword,
  deleteUser,
  ROLES,
  STATUSES,
};
