'use strict';

const ApiError = require('../utils/ApiError');

/**
 * Petite bibliothecque de validation sans dependance externe.
 * Chaque validateur retourne la valeur nettoyee ou lève ApiError(400).
 */

/**
 * @param {any} value
 * @param {string} field
 * @param {{min?: number, max?: number, integer?: boolean}} [opts]
 */
function requireNumber(value, field, opts = {}) {
  const n = typeof value === 'number' ? value : Number(value);
  if (value === undefined || value === null || value === '' || Number.isNaN(n)) {
    throw ApiError.badRequest(`Le champ "${field}" doit être un nombre`);
  }
  if (opts.integer && !Number.isInteger(n)) {
    throw ApiError.badRequest(`Le champ "${field}" doit être un entier`);
  }
  if (opts.min !== undefined && n < opts.min) {
    throw ApiError.badRequest(`Le champ "${field}" doit être supérieur ou égal à ${opts.min}`);
  }
  if (opts.max !== undefined && n > opts.max) {
    throw ApiError.badRequest(`Le champ "${field}" doit être inférieur ou égal à ${opts.max}`);
  }
  return n;
}

/**
 * @param {any} value
 * @param {string} field
 * @param {{min?: number, max?: number, trim?: boolean}} [opts]
 */
function requireString(value, field, opts = {}) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw ApiError.badRequest(`Le champ "${field}" est requis`);
  }
  const v = opts.trim === false ? value : value.trim();
  if (opts.min !== undefined && v.length < opts.min) {
    throw ApiError.badRequest(
      `Le champ "${field}" doit contenir au moins ${opts.min} caractères`
    );
  }
  if (opts.max !== undefined && v.length > opts.max) {
    throw ApiError.badRequest(
      `Le champ "${field}" doit contenir au plus ${opts.max} caractères`
    );
  }
  return v;
}

/**
 * @param {any} value
 * @param {string} field
 * @param {string[]} allowed
 */
function requireEnum(value, field, allowed) {
  if (!allowed.includes(value)) {
    throw ApiError.badRequest(
      `Le champ "${field}" doit être l'une des valeurs : ${allowed.join(', ')}`
    );
  }
  return value;
}

/**
 * Coordonnee latitude (Burundi approx : -3.5 a -2.0).
 * @param {any} value
 * @param {string} field
 * @param {{min: number, max: number}} range
 */
function requireLatitude(value, field, range = { min: -4.5, max: -1.5 }) {
  const n = requireNumber(value, field, range);
  return n;
}

/**
 * Coordonnee longitude (Burundi approx : 28.5 a 31.0).
 * @param {any} value
 * @param {string} field
 * @param {{min: number, max: number}} range
 */
function requireLongitude(value, field, range = { min: 28.0, max: 31.5 }) {
  const n = requireNumber(value, field, range);
  return n;
}

module.exports = {
  requireNumber,
  requireString,
  requireEnum,
  requireLatitude,
  requireLongitude,
};
