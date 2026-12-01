'use strict';

/**
 * Controllers des notifications (utilisateur connecte).
 */

const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/responseHelper');
const { requireNumber, requireEnum } = require('../utils/validator');
const notificationService = require('../services/notificationService');

// ---------- ABONNEMENTS ----------

const getSubscriptions = asyncHandler(async (req, res) => {
  const { items, total } = await notificationService.listSubscriptions(req.user.id);
  success(res, items, 'Abonnements récupérés', { total });
});

const subscribe = asyncHandler(async (req, res) => {
  const localityId = requireNumber(req.params.localityId, 'localityId', {
    integer: true,
    min: 1,
  });
  await notificationService.subscribe(req.user.id, localityId);
  success(res, { locality_id: localityId }, 'Abonnement aux alertes créé', undefined, 201);
});

const unsubscribe = asyncHandler(async (req, res) => {
  const localityId = requireNumber(req.params.localityId, 'localityId', {
    integer: true,
    min: 1,
  });
  await notificationService.unsubscribe(req.user.id, localityId);
  success(res, { locality_id: localityId }, 'Abonnement supprimé');
});

// ---------- NOTIFICATIONS ----------

const getNotifications = asyncHandler(async (req, res) => {
  const unreadOnly = req.query.unread === '1' || req.query.unread === 'true';
  const limit = req.query.limit ? Number(req.query.limit) : 30;
  const offset = req.query.offset ? Number(req.query.offset) : 0;

  const { items, total, unread } = await notificationService.listNotifications(req.user.id, {
    unreadOnly,
    limit,
    offset,
  });
  success(res, items, 'Notifications récupérées', { total, unread, unread_only: unreadOnly });
});

const scan = asyncHandler(async (req, res) => {
  const result = await notificationService.scanSubscriptions(req.user.id);
  success(res, result, 'Scan des alertes effectué', {
    scanned: result.scanned,
    created: result.created,
  });
});

const markAsRead = asyncHandler(async (req, res) => {
  const id = requireNumber(req.params.id, 'id', { integer: true, min: 1 });
  await notificationService.markAsRead(req.user.id, id);
  success(res, null, 'Notification marquée comme lue');
});

const markAllAsRead = asyncHandler(async (req, res) => {
  const count = await notificationService.markAllAsRead(req.user.id);
  success(res, { updated: count }, 'Toutes les notifications sont marquées comme lues');
});

module.exports = {
  getSubscriptions,
  subscribe,
  unsubscribe,
  getNotifications,
  scan,
  markAsRead,
  markAllAsRead,
};
