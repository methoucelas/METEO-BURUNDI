'use strict';

/**
 * Routes du module geolocalisation.
 * Lecture publique / ecriture admin (JWT + role admin).
 */

const express = require('express');
const controller = require('../controllers/locationController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();

// ---------- Recherche globale de localités ----------
router.get('/search', controller.searchLocalities);

// ---------- Provinces ----------
router.get('/provinces', controller.getProvinces);
router.get('/provinces/:id', controller.getProvinceById);
router.post('/provinces', protect, adminOnly, controller.createProvince);
router.put('/provinces/:id', protect, adminOnly, controller.updateProvinceById);
router.delete('/provinces/:id', protect, adminOnly, controller.deleteProvinceById);

// ---------- Communes ----------
router.get('/communes', controller.getCommunes);
router.get('/communes/:id', controller.getCommuneById);
router.post('/communes', protect, adminOnly, controller.createCommune);
router.put('/communes/:id', protect, adminOnly, controller.updateCommuneById);
router.delete('/communes/:id', protect, adminOnly, controller.deleteCommuneById);

// ---------- Localités ----------
router.get('/localities', controller.getLocalities);
router.get('/localities/:id', controller.getLocalityById);
router.post('/localities', protect, adminOnly, controller.createLocality);
router.put('/localities/:id', protect, adminOnly, controller.updateLocalityById);
router.delete('/localities/:id', protect, adminOnly, controller.deleteLocalityById);

module.exports = router;
