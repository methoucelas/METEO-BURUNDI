'use strict';

/**
 * Service d'authentification : inscription, connexion, profil.
 */

const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const ApiError = require('../utils/ApiError');
const userModel = require('../models/userModel');
const { query } = require('../config/database');
const { getJwtSecret } = require('../utils/jwtSecret');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

// Dossier des avatars (partage avec server.js : /uploads/avatars)
const AVATARS_DIR = path.join(__dirname, '..', 'uploads', 'avatars');

function signToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function publicUser(user) {
  return {
    id: user.id,
    full_name: user.full_name,
    email: user.email,
    role: user.role,
    status: user.status,
    photo: user.photo || null,
    created_at: user.created_at,
  };
}

/** Supprime le fichier d'un avatar (/uploads/avatars/xxx) s'il existe. */
function deleteAvatarFile(photo) {
  if (!photo) return;
  const filename = path.basename(photo);
  const target = path.join(AVATARS_DIR, filename);
  fs.rm(target, { force: true }, () => {});
}

/**
 * Inscription d'un utilisateur simple.
 * @param {{full_name: string, email: string, password: string}} data
 */
async function register({ full_name, email, password }) {
  if (!EMAIL_REGEX.test(email)) {
    throw ApiError.badRequest('Adresse email invalide');
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw ApiError.badRequest(
      `Le mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères`
    );
  }

  const existing = await userModel.findByEmail(email);
  if (existing) throw ApiError.conflict('Un compte existe déjà avec cet email');

  const hashed = await bcrypt.hash(password, 10);
  const user = await userModel.create({
    fullName: full_name,
    email,
    password: hashed,
    role: 'user', // le rôle admin ne s'attribue jamais soi-même
    status: 'active',
  });

  return { token: signToken(user), user: publicUser(user) };
}

/**
 * Connexion.
 * @param {{email: string, password: string}} credentials
 */
async function login({ email, password }) {
  const user = await userModel.findByEmail(email);
  if (!user) throw ApiError.unauthorized('Email ou mot de passe incorrect');
  if (user.status !== 'active') throw ApiError.forbidden('Compte désactivé ou suspendu');

  const match = await bcrypt.compare(password, user.password);
  if (!match) throw ApiError.unauthorized('Email ou mot de passe incorrect');

  return { token: signToken(user), user: publicUser(user) };
}

/** Profil de l'utilisateur connecte. */
async function getMe(userId) {
  const user = await userModel.findById(userId);
  if (!user) throw ApiError.notFound('Utilisateur introuvable');
  return user;
}

/**
 * Mise a jour du profil (nom, email et/ou mot de passe).
 * Le mot de passe actuel est exigé pour tout changement de mot de passe
 * ou d'email (changement sensible de l'identite du compte).
 */
async function updateMe(userId, { full_name, email, current_password, new_password }) {
  const user = await userModel.findById(userId);
  if (!user) throw ApiError.notFound('Utilisateur introuvable');

  // Ligne complete (avec hash) pour verifier le mot de passe actuel
  const full = await userModel.findByEmail(user.email);

  // Mise a jour du nom
  if (full_name) {
    await userModel.updateProfile(userId, { fullName: full_name });
  }

  // Changement d'email : format valide, mot de passe actuel, unicite
  if (email && email !== user.email) {
    if (!EMAIL_REGEX.test(email)) {
      throw ApiError.badRequest('Adresse email invalide');
    }
    if (!current_password) {
      throw ApiError.badRequest("Le mot de passe actuel est requis pour changer l'email");
    }
    const match = await bcrypt.compare(current_password, full.password);
    if (!match) throw ApiError.badRequest('Mot de passe actuel incorrect');

    const existing = await userModel.findByEmail(email);
    if (existing && Number(existing.id) !== Number(userId)) {
      throw ApiError.conflict('Un compte existe déjà avec cet email');
    }
    await userModel.updateEmail(userId, email);
  }

  // Mise a jour du mot de passe
  if (new_password) {
    if (!current_password) {
      throw ApiError.badRequest('Le mot de passe actuel est requis');
    }
    if (new_password.length < MIN_PASSWORD_LENGTH) {
      throw ApiError.badRequest(
        `Le nouveau mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères`
      );
    }
    const match = await bcrypt.compare(current_password, full.password);
    if (!match) throw ApiError.badRequest('Mot de passe actuel incorrect');

    await userModel.updatePassword(userId, await bcrypt.hash(new_password, 10));
  }

  return userModel.findById(userId);
}

/**
 * Enregistre la photo de profil (fichier deja valide par multer).
 * Supprime l'ancien fichier s'il y en a un.
 */
async function setPhoto(userId, filename) {
  const user = await userModel.findById(userId);
  if (!user) throw ApiError.notFound('Utilisateur introuvable');

  deleteAvatarFile(user.photo);
  const photo = `/uploads/avatars/${filename}`;
  return userModel.updatePhoto(userId, photo);
}

/** Retire la photo de profil (fichier + base). */
async function removePhoto(userId) {
  const user = await userModel.findById(userId);
  if (!user) throw ApiError.notFound('Utilisateur introuvable');

  deleteAvatarFile(user.photo);
  return userModel.updatePhoto(userId, null);
}

/**
 * Suppression du compte : desactivation (soft delete) du compte utilisateur.
 * Le mot de passe actuel est exigé.
 */
async function deleteMe(userId, { current_password }) {
  if (!current_password) {
    throw ApiError.badRequest('Le mot de passe actuel est requis pour supprimer le compte');
  }
  const user = await userModel.findByEmail((await userModel.findById(userId))?.email);
  if (!user) throw ApiError.notFound('Utilisateur introuvable');

  const match = await bcrypt.compare(current_password, user.password);
  if (!match) throw ApiError.badRequest('Mot de passe actuel incorrect');

  // Un dernier admin ne doit jamais supprimer son propre acces admin
  if (user.role === 'admin') {
    const admins = await query(
      "SELECT COUNT(*) AS n FROM users WHERE role = 'admin' AND status = 'active'"
    );
    if (Number(admins[0].n) <= 1) {
      throw ApiError.badRequest(
        'Impossible de supprimer le dernier compte administrateur actif'
      );
    }
  }

  await userModel.updateStatus(userId, 'inactive');
  deleteAvatarFile(user.photo);
}

module.exports = { register, login, getMe, updateMe, deleteMe, setPhoto, removePhoto, publicUser };
