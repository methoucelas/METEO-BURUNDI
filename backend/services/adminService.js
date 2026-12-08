'use strict';

/**
 * Service administrateur :
 *  - statistiques du tableau de bord
 *  - parametres de l'application (table settings)
 */

const userModel = require('../models/userModel');
const locationModel = require('../models/locationModel');
const notificationModel = require('../models/notificationModel');
const settingModel = require('../models/settingModel');

/** Valeurs par defaut (utilisees si la table est vide). */
const DEFAULT_SETTINGS = {
  siteName: 'Météo Burundi',
  refreshInterval: '30',
};

/**
 * Statistiques pour le tableau de bord admin.
 * Les cles users / provinces / communes / localities sont lues
 * directement par la page Dashboard du frontend.
 */
async function getStats() {
  const [users, admins, activeUsers, provinces, communes, localities, notifications] =
    await Promise.all([
      userModel.count(),
      userModel.count({ role: 'admin' }),
      userModel.count({ status: 'active' }),
      locationModel.findAllProvinces(),
      locationModel.findAllCommunes(),
      locationModel.countLocalities(),
      notificationModel.countAll(),
    ]);

  return {
    users,
    admins,
    active_users: activeUsers,
    provinces: provinces.length,
    communes: communes.length,
    localities,
    notifications,
    api: 'ok',
    generated_at: new Date().toISOString(),
  };
}

/** Parametres actuels (defauts + valeurs en base). */
async function getSettings() {
  const stored = await settingModel.getAll();
  const settings = { ...DEFAULT_SETTINGS };
  for (const [key, value] of Object.entries(stored)) {
    if (value !== null && value !== undefined && value !== '') settings[key] = value;
  }
  return settings;
}

/** Enregistre les parametres puis retourne l'etat complet. */
async function saveSettings(updates) {
  await settingModel.setMany(updates);
  return getSettings();
}

module.exports = { getStats, getSettings, saveSettings, DEFAULT_SETTINGS };
