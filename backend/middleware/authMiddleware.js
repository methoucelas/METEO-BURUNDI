'use strict';

/**
 * Middleware d'authentification (JWT).
 * - protect     : verifie le token et attache req.user
 * - adminOnly   : exige le role "admin"
 */

const jwt = require('jsonwebtoken');
const ApiError = require('../utils/ApiError');
const { query } = require('../config/database');
const { getJwtSecret } = require('../utils/jwtSecret');

/**
 * Extrait le token du header Authorization: Bearer <token>.
 * @param {import('express').Request} req
 * @returns {string|null}
 */
function extractToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  return null;
}

/**
 * Verifie l'identite de l'utilisateur et l'attache a req.user.
 */
async function protect(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) throw ApiError.unauthorized('Authentification requise');

    let payload;
    try {
      payload = jwt.verify(token, getJwtSecret());
    } catch (err) {
      throw ApiError.unauthorized('Token invalide ou expiré');
    }

    const rows = await query(
      'SELECT id, full_name, email, role, status FROM users WHERE id = ?',
      [payload.sub]
    );
    const user = rows[0];
    if (!user) throw ApiError.unauthorized('Utilisateur introuvable');
    if (user.status !== 'active') throw ApiError.forbidden('Compte désactivé ou suspendu');

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Autorise uniquement les administrateurs (a placer apres protect).
 */
function adminOnly(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return next(ApiError.forbidden('Accès réservé aux administrateurs'));
  }
  next();
}

module.exports = { protect, adminOnly, extractToken };
