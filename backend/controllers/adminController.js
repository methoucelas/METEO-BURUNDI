'use strict';

/**
 * Controllers administrateur : statistiques et parametres.
 */

const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/responseHelper');
const { requireString, requireNumber } = require('../utils/validator');
const ApiError = require('../utils/ApiError');
const adminService = require('../services/adminService');

/** GET /api/admin/stats — statistiques du tableau de bord. */
const getStats = asyncHandler(async (req, res) => {
  const stats = await adminService.getStats();
  success(res, stats, 'Statistiques récupérées');
});

/** GET /api/admin/settings — parametres actuels. */
const getSettings = asyncHandler(async (req, res) => {
  const settings = await adminService.getSettings();
  success(res, settings, 'Paramètres récupérés');
});

/** PUT /api/admin/settings — mise a jour partielle des parametres. */
const updateSettings = asyncHandler(async (req, res) => {
  const updates = {};

  if (req.body.siteName !== undefined) {
    updates.siteName = requireString(req.body.siteName, 'siteName', { min: 1, max: 100 });
  }
  if (req.body.refreshInterval !== undefined) {
    updates.refreshInterval = String(
      requireNumber(req.body.refreshInterval, 'refreshInterval', {
        integer: true,
        min: 1,
        max: 1440,
      })
    );
  }

  if (!Object.keys(updates).length) {
    throw ApiError.badRequest('Aucun paramètre reconnu à mettre à jour');
  }

  const settings = await adminService.saveSettings(updates);
  success(res, settings, 'Paramètres enregistrés');
});

module.exports = { getStats, getSettings, updateSettings };
