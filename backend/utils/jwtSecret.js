'use strict';

/**
 * Secret JWT unique pour signer/verifier les jetons.
 * - En production : secret obligatoire, fort (>= 32 caracteres) et different
 *   du defaut ; le serveur refuse de demarrer sinon.
 * - En developpement : un secret par defaut est tolere pour garder un
 *   demarrage immediat (les jetons sont invalides apres redemarrage).
 */

const DEFAULT_SECRET = 'change-me-in-production';
const MIN_LENGTH = 32;

function isProduction() {
  return process.env.NODE_ENV === 'production';
}

/**
 * Retourne le secret JWT, ou lève une erreur bloquante en production.
 * @returns {string}
 */
function getJwtSecret() {
  const secret = process.env.JWT_SECRET;

  if (isProduction()) {
    if (!secret || secret === DEFAULT_SECRET) {
      throw new Error(
        'JWT_SECRET manquant ou encore valeur par defaut. ' +
          'Generez-en un fort :  node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))"  ' +
          'puis renseignez-le dans .env avant de lancer en production.'
      );
    }
    if (secret.length < MIN_LENGTH) {
      throw new Error(
        `JWT_SECRET trop court (${secret.length} caracteres). ` +
          `Minimum ${MIN_LENGTH} caracteres exigees en production.`
      );
    }
  }

  return secret || DEFAULT_SECRET;
}

/**
 * Verifie le secret au demarrage du serveur.
 * Bloque le lancement en production, avertit en developpement.
 */
function checkJwtSecret() {
  if (isProduction()) {
    getJwtSecret(); // lève en cas de probleme
    return;
  }
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    console.warn('⚠️  JWT_SECRET non defini : secret de developpement utilise.');
  } else if (secret === DEFAULT_SECRET) {
    console.warn(
      "⚠️  JWT_SECRET = valeur par defaut acceptee en developpement " +
        '(le serveur refusera de demarrer ainsi en production).'
    );
  }
}

module.exports = { getJwtSecret, checkJwtSecret, MIN_LENGTH };
