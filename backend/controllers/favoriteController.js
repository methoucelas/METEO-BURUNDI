'use strict';

/**
 * Controllers des localités favorites.
 */

const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/responseHelper');
const { requireNumber } = require('../utils/validator');
const favoriteService = require('../services/favoriteService');

const getFavorites = asyncHandler(async (req, res) => {
  const { items, total } = await favoriteService.listFavorites(req.user.id);
  success(res, items, 'Favoris récupérés', { total });
});

const addFavorite = asyncHandler(async (req, res) => {
  const localityId = requireNumber(req.params.localityId, 'localityId', {
    integer: true,
    min: 1,
  });

  const { locality, total } = await favoriteService.addFavorite(req.user.id, localityId);
  success(res, { locality, total }, 'Localité ajoutée aux favoris', undefined, 201);
});

const removeFavorite = asyncHandler(async (req, res) => {
  const localityId = requireNumber(req.params.localityId, 'localityId', {
    integer: true,
    min: 1,
  });

  const { total } = await favoriteService.removeFavorite(req.user.id, localityId);
  success(res, { total }, 'Localité retirée des favoris');
});

module.exports = { getFavorites, addFavorite, removeFavorite };
