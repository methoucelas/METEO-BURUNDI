'use strict';

/**
 * Controllers du module geolocalisation.
 * Les handlers sont couverts par asyncHandler (erreurs -> errorMiddleware).
 */

const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/responseHelper');
const {
  requireNumber,
  requireString,
  requireLatitude,
  requireLongitude,
} = require('../utils/validator');
const locationService = require('../services/locationService');

// ---------- PROVINCES ----------

const getProvinces = asyncHandler(async (req, res) => {
  const provinces = await locationService.listProvinces();
  success(res, provinces, 'Provinces récupérées', { total: provinces.length });
});

const getProvinceById = asyncHandler(async (req, res) => {
  const id = requireNumber(req.params.id, 'id', { integer: true, min: 1 });
  const province = await locationService.getProvince(id);
  success(res, province, 'Province récupérée');
});

const createProvince = asyncHandler(async (req, res) => {
  const name = requireString(req.body.name, 'name', { min: 2, max: 100 });
  const description =
    req.body.description !== undefined && req.body.description !== null
      ? String(req.body.description)
      : null;

  const province = await locationService.createProvince({ name, description });
  success(res, province, 'Province créée', undefined, 201);
});

const updateProvinceById = asyncHandler(async (req, res) => {
  const id = requireNumber(req.params.id, 'id', { integer: true, min: 1 });
  const name = requireString(req.body.name, 'name', { min: 2, max: 100 });
  const description =
    req.body.description !== undefined && req.body.description !== null
      ? String(req.body.description)
      : null;

  const province = await locationService.updateProvince(id, { name, description });
  success(res, province, 'Province mise à jour');
});

const deleteProvinceById = asyncHandler(async (req, res) => {
  const id = requireNumber(req.params.id, 'id', { integer: true, min: 1 });
  await locationService.deleteProvince(id);
  success(res, null, 'Province supprimée');
});

// ---------- COMMUNES ----------

const getCommunes = asyncHandler(async (req, res) => {
  const provinceId = req.query.province_id
    ? requireNumber(req.query.province_id, 'province_id', { integer: true, min: 1 })
    : null;

  const communes = await locationService.listCommunes(provinceId);
  success(res, communes, 'Communes récupérées', { total: communes.length });
});

const getCommuneById = asyncHandler(async (req, res) => {
  const id = requireNumber(req.params.id, 'id', { integer: true, min: 1 });
  const commune = await locationService.getCommune(id);
  success(res, commune, 'Commune récupérée');
});

const createCommune = asyncHandler(async (req, res) => {
  const provinceId = requireNumber(req.body.province_id, 'province_id', {
    integer: true,
    min: 1,
  });
  const name = requireString(req.body.name, 'name', { min: 2, max: 100 });

  const commune = await locationService.createCommune({ provinceId, name });
  success(res, commune, 'Commune créée', undefined, 201);
});

const updateCommuneById = asyncHandler(async (req, res) => {
  const id = requireNumber(req.params.id, 'id', { integer: true, min: 1 });
  const provinceId = requireNumber(req.body.province_id, 'province_id', {
    integer: true,
    min: 1,
  });
  const name = requireString(req.body.name, 'name', { min: 2, max: 100 });

  const commune = await locationService.updateCommune(id, { provinceId, name });
  success(res, commune, 'Commune mise à jour');
});

const deleteCommuneById = asyncHandler(async (req, res) => {
  const id = requireNumber(req.params.id, 'id', { integer: true, min: 1 });
  await locationService.deleteCommune(id);
  success(res, null, 'Commune supprimée');
});

// ---------- LOCALITES ----------

const getLocalities = asyncHandler(async (req, res) => {
  const filters = {};

  if (req.query.province_id) {
    filters.provinceId = requireNumber(req.query.province_id, 'province_id', {
      integer: true,
      min: 1,
    });
  }
  if (req.query.commune_id) {
    filters.communeId = requireNumber(req.query.commune_id, 'commune_id', {
      integer: true,
      min: 1,
    });
  }
  if (req.query.q) {
    filters.search = String(req.query.q).trim();
  }

  filters.limit = req.query.limit
    ? requireNumber(req.query.limit, 'limit', { integer: true, min: 1, max: 200 })
    : 50;
  filters.offset = req.query.offset
    ? requireNumber(req.query.offset, 'offset', { integer: true, min: 0 })
    : 0;

  const { items, total } = await locationService.listLocalities(filters);
  success(res, items, 'Localités récupérées', {
    total,
    limit: filters.limit,
    offset: filters.offset,
  });
});

const getLocalityById = asyncHandler(async (req, res) => {
  const id = requireNumber(req.params.id, 'id', { integer: true, min: 1 });
  const locality = await locationService.getLocality(id);
  success(res, locality, 'Localité récupérée');
});

const searchLocalities = asyncHandler(async (req, res) => {
  const term = req.query.q ? String(req.query.q) : '';
  const limit = req.query.limit
    ? requireNumber(req.query.limit, 'limit', { integer: true, min: 1, max: 100 })
    : 20;

  const results = await locationService.searchLocalities(term, limit);
  success(res, results, 'Résultats de recherche', { total: results.length });
});

const createLocality = asyncHandler(async (req, res) => {
  const communeId = requireNumber(req.body.commune_id, 'commune_id', { integer: true, min: 1 });
  const name = requireString(req.body.name, 'name', { min: 2, max: 150 });
  const latitude = requireLatitude(req.body.latitude, 'latitude');
  const longitude = requireLongitude(req.body.longitude, 'longitude');
  const description =
    req.body.description !== undefined && req.body.description !== null
      ? String(req.body.description)
      : null;

  const locality = await locationService.createLocality({
    communeId,
    name,
    latitude,
    longitude,
    description,
  });
  success(res, locality, 'Localité créée', undefined, 201);
});

const updateLocalityById = asyncHandler(async (req, res) => {
  const id = requireNumber(req.params.id, 'id', { integer: true, min: 1 });
  const communeId = requireNumber(req.body.commune_id, 'commune_id', { integer: true, min: 1 });
  const name = requireString(req.body.name, 'name', { min: 2, max: 150 });
  const latitude = requireLatitude(req.body.latitude, 'latitude');
  const longitude = requireLongitude(req.body.longitude, 'longitude');
  const description =
    req.body.description !== undefined && req.body.description !== null
      ? String(req.body.description)
      : null;

  const locality = await locationService.updateLocality(id, {
    communeId,
    name,
    latitude,
    longitude,
    description,
  });
  success(res, locality, 'Localité mise à jour');
});

const deleteLocalityById = asyncHandler(async (req, res) => {
  const id = requireNumber(req.params.id, 'id', { integer: true, min: 1 });
  await locationService.deleteLocality(id);
  success(res, null, 'Localité supprimée');
});

module.exports = {
  getProvinces,
  getProvinceById,
  createProvince,
  updateProvinceById,
  deleteProvinceById,
  getCommunes,
  getCommuneById,
  createCommune,
  updateCommuneById,
  deleteCommuneById,
  getLocalities,
  getLocalityById,
  searchLocalities,
  createLocality,
  updateLocalityById,
  deleteLocalityById,
};
