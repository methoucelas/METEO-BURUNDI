'use strict';

/**
 * Planification des taches de fond (sans dependance externe) :
 *  - scan periodique des abonnements -> generation des notifications
 *  - purge des anciennes observations meteo (anti-croissance de la base)
 *
 * Config (.env) :
 *   SCHEDULER=off              : desactive tout (defaut : actif)
 *   NOTIF_SCAN_MINUTES=30      : frequence du scan des notifications
 *   PURGE_HOURS=24             : frequence de purge des observations
 *   OBSERVATION_RETENTION_DAYS=30 : duree de conservation des observations
 */

const { query } = require('../config/database');
const notificationModel = require('../models/notificationModel');
const weatherService = require('./weatherService');
const alertService = require('./alertService');

const SCAN_MINUTES = Math.max(1, Number(process.env.NOTIF_SCAN_MINUTES) || 30);
const PURGE_HOURS = Math.max(1, Number(process.env.PURGE_HOURS) || 24);
const RETENTION_DAYS = Math.max(1, Number(process.env.OBSERVATION_RETENTION_DAYS) || 30);

let scanTimer = null;
let purgeTimer = null;
let firstScanTimer = null;
let scanning = false;
let purging = false;

/**
 * Scan global : pour chaque localite abonnee (un seul appel Open-Meteo,
 * le cache du weather service s'applique), detecte les alertes et cree
 * les notifications de chaque utilisateur abonne (sans doublons).
 * @returns {Promise<{localities:number, users:number, created:number}>}
 */
async function scanAllSubscriptions() {
  if (scanning) return null; // anti-chevauchement
  scanning = true;
  try {
    const subs = await notificationModel.listAllSubscriptions();
    if (!subs.length) return { localities: 0, users: 0, created: 0 };

    // Regroupement : 1 requete meteo par localite, N notifications par user
    const byLocality = new Map();
    for (const s of subs) {
      if (!byLocality.has(s.locality_id)) byLocality.set(s.locality_id, []);
      byLocality.get(s.locality_id).push(s.user_id);
    }

    let created = 0;
    for (const [localityId, userIds] of byLocality) {
      try {
        const weather = await weatherService.getWeatherByLocality(localityId);
        const alerts = alertService.computeAlerts(weather);
        for (const userId of userIds) {
          for (const alert of alerts) {
            const isNew = await notificationModel.insertIfNew({
              userId,
              localityId,
              alertType: alert.type,
              severity: alert.severity,
              title: alert.title,
              message: alert.message,
              alertDate: alert.alert_date,
            });
            if (isNew) created++;
          }
        }
      } catch (err) {
        console.warn(`[Scheduler] Scan localite ${localityId} echoue :`, err.message);
      }
    }

    const stats = { localities: byLocality.size, users: subs.length, created };
    if (created > 0) console.log(`[Scheduler] Notifications generees :`, stats);
    return stats;
  } finally {
    scanning = false;
  }
}

/**
 * Supprime les observations plus vieilles que la duree de retention.
 * @returns {Promise<number>} lignes supprimees
 */
async function purgeObservations() {
  if (purging) return 0;
  purging = true;
  try {
    const result = await query(
      'DELETE FROM weather_observations WHERE fetched_at < NOW() - INTERVAL ? DAY',
      [RETENTION_DAYS]
    );
    if (result.affectedRows > 0) {
      console.log(`[Scheduler] Purge observations : ${result.affectedRows} ligne(s) > ${RETENTION_DAYS} j`);
    }
    return result.affectedRows;
  } finally {
    purging = false;
  }
}

/** Lance les taches de fond (idempotent). */
function startScheduler() {
  if (process.env.SCHEDULER === 'off') {
    console.log('[Scheduler] Desactive (SCHEDULER=off)');
    return;
  }
  if (scanTimer) return;

  // Premier scan leger apres le demarrage (ne retarde pas le boot)
  firstScanTimer = setTimeout(() => {
    scanAllSubscriptions().catch((err) => console.warn('[Scheduler] Scan :', err.message));
  }, 60 * 1000);

  scanTimer = setInterval(() => {
    scanAllSubscriptions().catch((err) => console.warn('[Scheduler] Scan :', err.message));
  }, SCAN_MINUTES * 60 * 1000);

  purgeTimer = setInterval(() => {
    purgeObservations().catch((err) => console.warn('[Scheduler] Purge :', err.message));
  }, PURGE_HOURS * 60 * 60 * 1000);

  // Purge initiale (nettoie une base qui a tourne sans scheduler)
  purgeObservations().catch((err) => console.warn('[Scheduler] Purge :', err.message));

  console.log(
    `[Scheduler] Actif : scan notifications / ${SCAN_MINUTES} min, ` +
      `purge observations / ${PURGE_HOURS} h (rétention ${RETENTION_DAYS} j)`
  );
}

/** Arrete proprement les taches de fond. */
function stopScheduler() {
  if (firstScanTimer) clearTimeout(firstScanTimer);
  if (scanTimer) clearInterval(scanTimer);
  if (purgeTimer) clearInterval(purgeTimer);
  firstScanTimer = scanTimer = purgeTimer = null;
}

module.exports = { startScheduler, stopScheduler, scanAllSubscriptions, purgeObservations };
