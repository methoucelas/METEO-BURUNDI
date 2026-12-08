'use strict';

/**
 * Modele des parametres de l'application (table settings, cle/valeur).
 */

const { query } = require('../config/database');

/** @returns {Promise<Object<string, string|null>>} { cle: valeur } */
async function getAll() {
  const rows = await query('SELECT setting_key, setting_value FROM settings');
  const settings = {};
  for (const row of rows) settings[row.setting_key] = row.setting_value;
  return settings;
}

/** Enregistre (upsert) plusieurs parametres d'un coup. */
async function setMany(settings) {
  for (const [key, value] of Object.entries(settings)) {
    await query(
      `INSERT INTO settings (setting_key, setting_value) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
      [key, value === null || value === undefined ? null : String(value)]
    );
  }
  return true;
}

module.exports = { getAll, setMany };
