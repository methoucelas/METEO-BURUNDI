'use strict';

/**
 * Controllers d'authentification.
 */

const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/responseHelper');
const { requireString } = require('../utils/validator');
const ApiError = require('../utils/ApiError');
const authService = require('../services/authService');

const register = asyncHandler(async (req, res) => {
  const full_name = requireString(req.body.full_name, 'full_name', { min: 3, max: 150 });
  const email = requireString(req.body.email, 'email', { max: 150 }).toLowerCase();
  const password = requireString(req.body.password, 'password', { max: 255 });

  const result = await authService.register({ full_name, email, password });
  success(res, result, 'Inscription réussie', undefined, 201);
});

const login = asyncHandler(async (req, res) => {
  const email = requireString(req.body.email, 'email', { max: 150 }).toLowerCase();
  const password = requireString(req.body.password, 'password', { max: 255 });

  const result = await authService.login({ email, password });
  success(res, result, 'Connexion réussie');
});

const getMe = asyncHandler(async (req, res) => {
  const user = await authService.getMe(req.user.id);
  success(res, user, 'Profil récupéré');
});

const updateMe = asyncHandler(async (req, res) => {
  const full_name =
    req.body.full_name !== undefined ? requireString(req.body.full_name, 'full_name', { min: 3, max: 150 }) : null;
  const email =
    req.body.email !== undefined ? requireString(req.body.email, 'email', { max: 150 }).toLowerCase() : null;

  const user = await authService.updateMe(req.user.id, {
    full_name,
    email,
    current_password: req.body.current_password || null,
    new_password: req.body.new_password || null,
  });
  success(res, user, 'Profil mis à jour');
});

const uploadPhoto = asyncHandler(async (req, res) => {
  if (!req.file) throw ApiError.badRequest('Aucun fichier reçu (champ « photo » attendu)');
  const user = await authService.setPhoto(req.user.id, req.file.filename);
  success(res, user, 'Photo de profil mise à jour');
});

const deletePhoto = asyncHandler(async (req, res) => {
  const user = await authService.removePhoto(req.user.id);
  success(res, user, 'Photo de profil supprimée');
});

const deleteMe = asyncHandler(async (req, res) => {
  await authService.deleteMe(req.user.id, {
    current_password: req.body.current_password || null,
  });
  success(res, null, 'Compte supprimé');
});

module.exports = { register, login, getMe, updateMe, deleteMe, uploadPhoto, deletePhoto };
