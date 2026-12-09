'use strict';

/**
 * Modeles des abonnements et notifications (alertes meteo).
 */

const { query } = require('../config/database');

// ---------- ABONNEMENTS ----------

async function listSubscriptions(userId) {
  return query(
    `SELECT s.id AS subscription_id, s.created_at AS subscribed_at,
            l.id AS locality_id, l.name, l.latitude, l.longitude,
            c.name AS commune_name, p.name AS province_name
     FROM notification_subscriptions s
     JOIN localities l ON l.id = s.locality_id
     JOIN communes c ON c.id = l.commune_id
     JOIN provinces p ON p.id = c.province_id
     WHERE s.user_id = ?
     ORDER BY s.created_at DESC`,
    [userId]
  );
}

async function isSubscribed(userId, localityId) {
  const rows = await query(
    'SELECT id FROM notification_subscriptions WHERE user_id = ? AND locality_id = ?',
    [userId, localityId]
  );
  return rows.length > 0;
}

/**
 * Tous les abonnements (tous utilisateurs) — utilisé par le scan planifie.
 * @returns {Promise<Array<{user_id:number, locality_id:number, name:string}>>}
 */
async function listAllSubscriptions() {
  return query(
    `SELECT s.user_id, s.locality_id, l.name
     FROM notification_subscriptions s
     JOIN localities l ON l.id = s.locality_id
     ORDER BY s.locality_id, s.user_id`
  );
}

async function subscribe(userId, localityId) {
  const result = await query(
    'INSERT IGNORE INTO notification_subscriptions (user_id, locality_id) VALUES (?, ?)',
    [userId, localityId]
  );
  return result.affectedRows > 0;
}

async function unsubscribe(userId, localityId) {
  const result = await query(
    'DELETE FROM notification_subscriptions WHERE user_id = ? AND locality_id = ?',
    [userId, localityId]
  );
  return result.affectedRows > 0;
}

// ---------- NOTIFICATIONS ----------

/**
 * Insere une notification en ignorant les doublons
 * (cle unique user + localite + type + date).
 * @returns {boolean} true si une nouvelle notification a ete creee
 */
async function insertIfNew(notification) {
  const result = await query(
    `INSERT IGNORE INTO notifications
       (user_id, locality_id, alert_type, severity, title, message, alert_date)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      notification.userId,
      notification.localityId,
      notification.alertType,
      notification.severity,
      notification.title,
      notification.message,
      notification.alertDate,
    ]
  );
  return result.affectedRows > 0;
}

async function listNotifications(userId, { unreadOnly = false, limit = 30, offset = 0 } = {}) {
  const where = ['n.user_id = ?'];
  const params = [userId];

  if (unreadOnly) where.push('n.is_read = 0');

  params.push(Number(limit), Number(offset));

  return query(
    `SELECT n.id, n.alert_type, n.severity, n.title, n.message,
            n.alert_date, n.is_read, n.created_at,
            l.id AS locality_id, l.name AS locality_name,
            c.name AS commune_name, p.name AS province_name
     FROM notifications n
     JOIN localities l ON l.id = n.locality_id
     JOIN communes c ON c.id = l.commune_id
     JOIN provinces p ON p.id = c.province_id
     WHERE ${where.join(' AND ')}
     ORDER BY n.created_at DESC
     LIMIT ? OFFSET ?`,
    params
  );
}

async function countNotifications(userId, { unreadOnly = false } = {}) {
  const where = ['user_id = ?'];
  const params = [userId];
  if (unreadOnly) where.push('is_read = 0');

  const rows = await query(
    `SELECT COUNT(*) AS total FROM notifications WHERE ${where.join(' AND ')}`,
    params
  );
  return rows[0].total;
}

/** Nombre total de notifications (tous utilisateurs) — statistiques admin. */
async function countAll() {
  const rows = await query('SELECT COUNT(*) AS total FROM notifications');
  return rows[0].total;
}

async function markAsRead(userId, notificationId) {
  const result = await query(
    'UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?',
    [notificationId, userId]
  );
  return result.affectedRows > 0;
}

async function markAllAsRead(userId) {
  const result = await query(
    'UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0',
    [userId]
  );
  return result.affectedRows;
}

module.exports = {
  listSubscriptions,
  listAllSubscriptions,
  isSubscribed,
  subscribe,
  unsubscribe,
  insertIfNew,
  listNotifications,
  countNotifications,
  countAll,
  markAsRead,
  markAllAsRead,
};
