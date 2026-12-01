'use strict';

/**
 * Controllers meteo actuelle + previsions.
 */

const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/responseHelper');
const { requireNumber, requireLatitude, requireLongitude } = require('../utils/validator');
const weatherService = require('../services/weatherService');

// ---------- COORDONNEES ----------

const getCurrentByCoordinates = asyncHandler(async (req, res) => {
  const latitude = requireLatitude(req.query.latitude ?? req.query.lat, 'latitude', {
    min: -90,
    max: 90,
  });
  const longitude = requireLongitude(req.query.longitude ?? req.query.lon, 'longitude', {
    min: -180,
    max: 180,
  });

  const data = await weatherService.getCurrentByCoordinates({ latitude, longitude });
  success(res, data, 'Météo actuelle récupérée');
});

const getWeatherByCoordinates = asyncHandler(async (req, res) => {
  const latitude = requireLatitude(req.query.latitude ?? req.query.lat, 'latitude', {
    min: -90,
    max: 90,
  });
  const longitude = requireLongitude(req.query.longitude ?? req.query.lon, 'longitude', {
    min: -180,
    max: 180,
  });
  const days = req.query.days
    ? requireNumber(req.query.days, 'days', { integer: true, min: 1, max: 16 })
    : 7;

  const data = await weatherService.getWeatherByCoordinates({ latitude, longitude, days });
  success(res, data, 'Météo récupérée');
});

// ---------- LOCALITE ----------

const getWeatherByLocality = asyncHandler(async (req, res) => {
  const localityId = requireNumber(req.params.localityId, 'localityId', {
    integer: true,
    min: 1,
  });

  const data = await weatherService.getWeatherByLocality(localityId);
  success(res, data, 'Météo de la localité récupérée');
});

const getObservations = asyncHandler(async (req, res) => {
  const localityId = requireNumber(req.params.localityId, 'localityId', {
    integer: true,
    min: 1,
  });
  const limit = req.query.limit
    ? requireNumber(req.query.limit, 'limit', { integer: true, min: 1, max: 500 })
    : 24;

  const data = await weatherService.getObservationsByLocality(localityId, limit);
  success(res, data, 'Observations récupérées');
});

module.exports = {
  getCurrentByCoordinates,
  getWeatherByCoordinates,
  getWeatherByLocality,
  getObservations,
};
