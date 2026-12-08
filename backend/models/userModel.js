'use strict';

/**
 * Modele Utilisateurs (table users).
 */

const { query } = require('../config/database');

const PUBLIC_FIELDS =
  'id, full_name, email, role, status, photo, created_at, updated_at';

async function findByEmail(email) {
  const rows = await query(`SELECT * FROM users WHERE email = ?`, [email]);
  return rows[0] || null;
}

async function findById(id) {
  const rows = await query(`SELECT ${PUBLIC_FIELDS} FROM users WHERE id = ?`, [id]);
  return rows[0] || null;
}

/** Liste des utilisateurs (filtres optionnels, pour l'administrateur). */
async function findAll({ search = null, role = null, status = null, limit = 25, offset = 0 } = {}) {
  const where = [];
  const params = [];

  if (search) {
    where.push('(full_name LIKE ? OR email LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }
  if (role) {
    where.push('role = ?');
    params.push(role);
  }
  if (status) {
    where.push('status = ?');
    params.push(status);
  }

  const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  params.push(Number(limit), Number(offset));

  return query(
    `SELECT ${PUBLIC_FIELDS}
     FROM users
     ${whereClause}
     ORDER BY created_at DESC
     LIMIT ? OFFSET ?`,
    params
  );
}

async function count({ search = null, role = null, status = null } = {}) {
  const where = [];
  const params = [];

  if (search) {
    where.push('(full_name LIKE ? OR email LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }
  if (role) {
    where.push('role = ?');
    params.push(role);
  }
  if (status) {
    where.push('status = ?');
    params.push(status);
  }

  const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const rows = await query(`SELECT COUNT(*) AS total FROM users ${whereClause}`, params);
  return rows[0].total;
}

async function create({ fullName, email, password, role = 'user', status = 'active' }) {
  const result = await query(
    `INSERT INTO users (full_name, email, password, role, status)
     VALUES (?, ?, ?, ?, ?)`,
    [fullName, email, password, role, status]
  );
  return findById(result.insertId);
}

async function updateProfile(id, { fullName }) {
  await query('UPDATE users SET full_name = ? WHERE id = ?', [fullName, id]);
  return findById(id);
}

async function updateEmail(id, email) {
  await query('UPDATE users SET email = ? WHERE id = ?', [email, id]);
  return findById(id);
}

async function updatePassword(id, hashedPassword) {
  await query('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, id]);
  return true;
}

async function updateRole(id, role) {
  await query('UPDATE users SET role = ? WHERE id = ?', [role, id]);
  return findById(id);
}

async function updateStatus(id, status) {
  await query('UPDATE users SET status = ? WHERE id = ?', [status, id]);
  return findById(id);
}

/** Enregistre (ou supprime : photo = null) la photo de profil. */
async function updatePhoto(id, photo) {
  await query('UPDATE users SET photo = ? WHERE id = ?', [photo, id]);
  return findById(id);
}

async function remove(id) {
  const result = await query('DELETE FROM users WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

module.exports = {
  PUBLIC_FIELDS,
  findByEmail,
  findById,
  findAll,
  count,
  create,
  updateProfile,
  updateEmail,
  updatePassword,
  updateRole,
  updateStatus,
  updatePhoto,
  remove,
};
