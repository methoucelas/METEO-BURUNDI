'use strict';

/**
 * Utilitaires de normalisation des dates.
 * Les colonnes DATE de MySQL sont retournees en objets Date par mysql2 :
 * on les convertit en chaine ISO "AAAA-MM-JJ" pour toutes les sorties API.
 */

/**
 * @param {string|Date|null|undefined} value
 * @returns {string|null} "AAAA-MM-JJ"
 */
function toDateISO(value) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'string') return value.slice(0, 10);
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  return String(value);
}

module.exports = { toDateISO };
