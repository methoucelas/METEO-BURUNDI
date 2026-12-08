'use strict';

const ApiError = require('../utils/ApiError');
const { error } = require('../utils/responseHelper');

/**
 * Middleware 404 : route inexistante.
 */
function notFoundHandler(req, res) {
  error(res, 404, `Route introuvable : ${req.method} ${req.originalUrl}`);
}

/**
 * Middleware global de gestion des erreurs.
 * Place en dernier dans app.use().
 */
// eslint-disable-next-line no-unused-vars

function errorHandler(err, req, res, next) {
  if (err instanceof ApiError) {
    return error(res, err.statusCode, err.message, err.errors);
  }

  // Erreurs de syntaxe JSON / corps de requete (Express 5)
  if (err && (err.type === 'entity.parse.failed' || err.status === 400)) {
    return error(res, 400, 'Corps JSON invalide');
  }

  // Erreurs d'upload (multer) : taille / fichier absent
  if (err && err.name === 'MulterError') {
    const msg =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Fichier trop volumineux (5 Mo maximum)'
        : `Erreur d'upload : ${err.message}`;
    return error(res, 400, msg);
  }

  // Erreurs MySQL (contraintes uniques, etc.)
  if (err && err.code && String(err.code).startsWith('ER_')) {
    if (err.code === 'ER_DUP_ENTRY') {
      return error(res, 409, 'Enregistrement déjà existant');
    }
    if (err.code === 'ER_NO_REFERENCED_ROW_2') {
      return error(res, 400, 'Référence invalide : l\'élément lié est introuvable');
    }
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return error(res, 409, 'Suppression impossible : des éléments sont liés à cet enregistrement');
    }
    console.error('[MySQL]', err.code, err.message);
    return error(res, 400, 'Erreur base de données');
  }

  console.error('[Erreur inattendue]', err);
  const status = err && err.statusCode ? err.statusCode : 500;
  const message =
    status === 500 && process.env.NODE_ENV === 'production'
      ? 'Erreur interne du serveur'
      : (err && err.message) || 'Erreur interne du serveur';
  return error(res, status, message);
}

module.exports = { notFoundHandler, errorHandler };
