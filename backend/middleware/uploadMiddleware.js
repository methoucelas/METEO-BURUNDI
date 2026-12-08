'use strict';

/**
 * Upload de photos de profil (multer, disque local).
 * Regles : images uniquement, 5 Mo maximum, nom de fichier aleatoire.
 */

const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const ApiError = require('../utils/ApiError');

const AVATARS_DIR = path.join(__dirname, '..', 'uploads', 'avatars');

const ALLOWED_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, AVATARS_DIR),
  filename: (req, file, cb) => {
    const ext = ALLOWED_TYPES[file.mimetype] || '.jpg';
    const unique = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
    cb(null, `avatar-${req.user.id}-${unique}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 Mo
  fileFilter: (req, file, cb) => {
    if (ALLOWED_TYPES[file.mimetype]) return cb(null, true);
    cb(ApiError.badRequest('Format d\'image non autorisé (JPEG, PNG, WebP ou GIF uniquement)'));
  },
});

module.exports = { upload };
