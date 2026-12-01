'use strict';

/**
 * Service de notifications : abonnements aux alertes d'une localite,
 * generation des notifications a partir des alertes meteo, consultation
 * et accusés de lecture.
 */

const ApiError = require('../utils/ApiError');
const notificationModel = require('../models/notificationModel');
const weatherService = require('./weatherService');
const alertService = require('./alertService');

// ---------- ABONNEMENTS ----------

async function listSubscriptions(userId) {
  const items = await notificationModel.listSubscriptions(userId);
  return { items, total: items.length };
}

async function subscribe(userId, localityId) {
  await weatherService.loadLocality(localityId); // 404 si inexistante
  const created = await notificationModel.subscribe(userId, localityId);
  if (!created) throw ApiError.conflict('Vous êtes déjà abonné aux alertes de cette localité');
  return { locality_id: localityId };
}

async function unsubscribe(userId, localityId) {
  const removed = await notificationModel.unsubscribe(userId, localityId);
  if (!removed) throw ApiError.notFound('Abonnement introuvable');
  return { locality_id: localityId };
}

// ---------- GENERATION DES NOTIFICATIONS ----------

/**
 * Scanne les localites abonnees, detecte les mauvaises conditions
 * et enregistre les notifications (sans doublons).
 *
 * @param {number} userId
 * @returns {Promise<{scanned: number, created: number, alerts: Array}}}
 */
async function scanSubscriptions(userId) {
  const subscriptions = await notificationModel.listSubscriptions(userId);

  let created = 0;
  const allAlerts = [];

  for (const sub of subscriptions) {
    try {
      const weather = await weatherService.getWeatherByLocality(sub.locality_id);
      const alerts = alertService.computeAlerts(weather);

      for (const alert of alerts) {
        allAlerts.push({ ...alert, locality: sub.name });
        const isNew = await notificationModel.insertIfNew({
          userId,
          localityId: sub.locality_id,
          alertType: alert.type,
          severity: alert.severity,
          title: alert.title,
          message: alert.message,
          alertDate: alert.alert_date,
        });
        if (isNew) created++;
      }
    } catch (err) {
      console.warn(`[Notifications] Scan échoué (localité ${sub.locality_id}) :`, err.message);
    }
  }

  return { scanned: subscriptions.length, created, alerts: allAlerts };
}

// ---------- CONSULTATION ----------

async function listNotifications(userId, { unreadOnly = false, limit = 30, offset = 0 } = {}) {
  const items = await notificationModel.listNotifications(userId, {
    unreadOnly,
    limit,
    offset,
  });
  const total = await notificationModel.countNotifications(userId, { unreadOnly });
  const unread = await notificationModel.countNotifications(userId, { unreadOnly: true });
  return { items, total, unread };
}

async function markAsRead(userId, notificationId) {
  const updated = await notificationModel.markAsRead(userId, notificationId);
  if (!updated) throw ApiError.notFound('Notification introuvable');
  return true;
}

async function markAllAsRead(userId) {
  return notificationModel.markAllAsRead(userId);
}

module.exports = {
  listSubscriptions,
  subscribe,
  unsubscribe,
  scanSubscriptions,
  listNotifications,
  markAsRead,
  markAllAsRead,
};
