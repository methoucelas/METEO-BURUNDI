'use strict';

/**
 * Service d'authentification : inscription, connexion, profil.
 */

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const ApiError = require('../utils/ApiError');
const userModel = require('../models/userModel');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

function signToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role },
    process.env.JWT_SECRET || 'change-me-in-production',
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
    created_at: user.created_at,
  };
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
 * Mise a jour du profil (nom et/ou mot de passe).
 * Le mot de passe actuel est exigé pour tout changement de mot de passe.
 */
async function updateMe(userId, { full_name, current_password, new_password }) {
  const user = await userModel.findById(userId);
  if (!user) throw ApiError.notFound('Utilisateur introuvable');

  // Mise a jour du nom
  if (full_name) {
    await userModel.updateProfile(userId, { fullName: full_name });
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
    const full = await userModel.findByEmail(user.email);
    const match = await bcrypt.compare(current_password, full.password);
    if (!match) throw ApiError.badRequest('Mot de passe actuel incorrect');

    await userModel.updatePassword(userId, await bcrypt.hash(new_password, 10));
  }

  return userModel.findById(userId);
}

module.exports = { register, login, getMe, updateMe, publicUser };
