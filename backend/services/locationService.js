'use strict';

/**
 * Service de logique metier pour la geolocalisation.
 */

const ApiError = require('../utils/ApiError');
const locationModel = require('../models/locationModel');

// ---------- PROVINCES ----------

async function listProvinces() {
  return locationModel.findAllProvinces();
}

async function getProvince(id) {
  const province = await locationModel.findProvinceById(id);
  if (!province) throw ApiError.notFound('Province introuvable');
  return province;
}

async function createProvince(data) {
  const existing = await locationModel.findProvinceByName(data.name);
  if (existing) throw ApiError.conflict(`La province "${data.name}" existe déjà`);
  return locationModel.createProvince(data);
}

async function updateProvince(id, data) {
  await getProvince(id);
  const existing = await locationModel.findProvinceByName(data.name);
  if (existing && existing.id !== Number(id)) {
    throw ApiError.conflict(`La province "${data.name}" existe déjà`);
  }
  return locationModel.updateProvince(id, data);
}

async function deleteProvince(id) {
  await getProvince(id);
  const deleted = await locationModel.deleteProvince(id);
  if (!deleted) throw ApiError.notFound('Province introuvable');
  return true;
}

// ---------- COMMUNES ----------

async function listCommunes(provinceId = null) {
  if (provinceId) await getProvince(provinceId);
  return locationModel.findAllCommunes({ provinceId });
}

async function getCommune(id) {
  const commune = await locationModel.findCommuneById(id);
  if (!commune) throw ApiError.notFound('Commune introuvable');
  return commune;
}

async function createCommune(data) {
  await getProvince(data.provinceId);
  return locationModel.createCommune(data);
}

async function updateCommune(id, data) {
  await getCommune(id);
  await getProvince(data.provinceId);
  return locationModel.updateCommune(id, data);
}

async function deleteCommune(id) {
  await getCommune(id);
  const deleted = await locationModel.deleteCommune(id);
  if (!deleted) throw ApiError.notFound('Commune introuvable');
  return true;
}

// ---------- LOCALITES ----------

async function listLocalities(filters) {
  const items = await locationModel.findAllLocalities(filters);
  const total = await locationModel.countLocalities(filters);
  return { items, total };
}

async function getLocality(id) {
  const locality = await locationModel.findLocalityById(id);
  if (!locality) throw ApiError.notFound('Localité introuvable');
  return locality;
}

async function searchLocalities(name, limit) {
  if (!name || String(name).trim().length < 2) {
    throw ApiError.badRequest('Le terme de recherche doit contenir au moins 2 caractères');
  }
  return locationModel.searchLocalitiesByName(String(name).trim(), limit);
}

async function createLocality(data) {
  await getCommune(data.communeId);
  return locationModel.createLocality(data);
}

async function updateLocality(id, data) {
  await getLocality(id);
  await getCommune(data.communeId);
  return locationModel.updateLocality(id, data);
}

async function deleteLocality(id) {
  await getLocality(id);
  const deleted = await locationModel.deleteLocality(id);
  if (!deleted) throw ApiError.notFound('Localité introuvable');
  return true;
}

module.exports = {
  listProvinces,
  getProvince,
  createProvince,
  updateProvince,
  deleteProvince,
  listCommunes,
  getCommune,
  createCommune,
  updateCommune,
  deleteCommune,
  listLocalities,
  getLocality,
  searchLocalities,
  createLocality,
  updateLocality,
  deleteLocality,
};
