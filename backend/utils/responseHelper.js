'use strict';

/**
 * Helpers de reponse JSON standardisees.
 * Toutes les reponses de l'API suivent le meme format :
 * { success: boolean, message?: string, data?: any, meta?: object }
 */

/**
 * Reponse de succes.
 * @param {import('express').Response} res
 * @param {any} data
 * @param {string} [message]
 * @param {object} [meta]
 * @param {number} [status]
 */
function success(res, data = null, message = 'OK', meta = undefined, status = 200) {
  const body = { success: true, message };
  if (data !== null && data !== undefined) body.data = data;
  if (meta) body.meta = meta;
  return res.status(status).json(body);
}

/**
 * Reponse d'erreur.
 * @param {import('express').Response} res
 * @param {number} status
 * @param {string} message
 * @param {any} [errors]
 */
function error(res, status, message, errors = undefined) {
  const body = { success: false, message };
  if (errors) body.errors = errors;
  return res.status(status).json(body);
}

module.exports = { success, error };
