'use strict';

/**
 * Modele des localités favorites (table favorite_locations).
 */

const { query } = require('../config/database');

/** Liste des favoris d'un utilisateur (avec infos geographiques completes). */
async function listByUser(userId) {
  return query(
    `SELECT f.id AS favorite_id, f.created_at AS added_at,
            l.id AS locality_id, l.name, l.latitude, l.longitude, l.description,
            c.name AS commune_name, p.name AS province_name
     FROM favorite_locations f
     JOIN localities l ON l.id = f.locality_id
     JOIN communes c ON c.id = l.commune_id
     JOIN provinces p ON p.id = c.province_id
     WHERE f.user_id = ?
     ORDER BY f.created_at DESC`,
    [userId]
  );
}

async function exists(userId, localityId) {
  const rows = await query(
    'SELECT id FROM favorite_locations WHERE user_id = ? AND locality_id = ?',
    [userId, localityId]
  );
  return rows.length > 0;
}

async function add(userId, localityId) {
  const result = await query(
    'INSERT INTO favorite_locations (user_id, locality_id) VALUES (?, ?)',
    [userId, localityId]
  );
  return result.insertId;
}

async function remove(userId, localityId) {
  const result = await query(
    'DELETE FROM favorite_locations WHERE user_id = ? AND locality_id = ?',
    [userId, localityId]
  );
  return result.affectedRows > 0;
}

async function countByUser(userId) {
  const rows = await query(
    'SELECT COUNT(*) AS total FROM favorite_locations WHERE user_id = ?',
    [userId]
  );
  return rows[0].total;
}

module.exports = { listByUser, exists, add, remove, countByUser };
