'use strict';

/**
 * Service des localités favorites.
 */

const ApiError = require('../utils/ApiError');
const favoriteModel = require('../models/favoriteModel');
const locationModel = require('../models/locationModel');

/** Liste des favoris de l'utilisateur. */
async function listFavorites(userId) {
  const items = await favoriteModel.listByUser(userId);
  return { items, total: items.length };
}

// Ajoute la localite aux favoris ET s'abonne automatiquement aux alertes
async function addFavorite(userId, localityId) {
  const locality = await locationModel.findLocalityById(localityId);
  if (!locality) throw ApiError.notFound('Localité introuvable');

  if (await favoriteModel.exists(userId, localityId)) {
    throw ApiError.conflict('Cette localité est déjà dans vos favoris');
  }

  await favoriteModel.add(userId, localityId);

  // Abonnement automatique aux notifications de mauvaise meteo
  try {
    const notificationModel = require('../models/notificationModel');
    await notificationModel.subscribe(userId, localityId);
  } catch (err) {
    console.warn('[Favorites] Abonnement notification échoué :', err.message);
  }

  return { locality, total: await favoriteModel.countByUser(userId) };
}

/** Retire une localite des favoris. */
async function removeFavorite(userId, localityId) {
  const removed = await favoriteModel.remove(userId, localityId);
  if (!removed) throw ApiError.notFound('Cette localité n\'est pas dans vos favoris');
  return { total: await favoriteModel.countByUser(userId) };
}

module.exports = { listFavorites, addFavorite, removeFavorite };
