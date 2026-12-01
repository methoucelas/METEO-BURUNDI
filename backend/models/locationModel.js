'use strict';

/**
 * Modeles de donnees geographiques : provinces, communes, localités.
 * Toutes les fonctions sont async et utilisent des requetes parametrees.
 */

const { query } = require('../config/database');

// ---------- PROVINCES ----------

async function findAllProvinces() {
  return query(
    `SELECT p.*,
            (SELECT COUNT(*) FROM communes c WHERE c.province_id = p.id) AS commune_count
     FROM provinces p
     ORDER BY p.name`
  );
}

async function findProvinceById(id) {
  const rows = await query('SELECT * FROM provinces WHERE id = ?', [id]);
  return rows[0] || null;
}

async function findProvinceByName(name) {
  const rows = await query('SELECT * FROM provinces WHERE name = ?', [name]);
  return rows[0] || null;
}

async function createProvince({ name, description = null }) {
  const result = await query(
    'INSERT INTO provinces (name, description) VALUES (?, ?)',
    [name, description]
  );
  return findProvinceById(result.insertId);
}

async function updateProvince(id, { name, description = null }) {
  await query('UPDATE provinces SET name = ?, description = ? WHERE id = ?', [
    name,
    description,
    id,
  ]);
  return findProvinceById(id);
}

async function deleteProvince(id) {
  const result = await query('DELETE FROM provinces WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

// ---------- COMMUNES ----------

async function findAllCommunes({ provinceId = null } = {}) {
  if (provinceId) {
    return query(
      `SELECT c.*, p.name AS province_name
       FROM communes c
       JOIN provinces p ON p.id = c.province_id
       WHERE c.province_id = ?
       ORDER BY c.name`,
      [provinceId]
    );
  }
  return query(
    `SELECT c.*, p.name AS province_name
     FROM communes c
     JOIN provinces p ON p.id = c.province_id
     ORDER BY c.name`
  );
}

async function findCommuneById(id) {
  const rows = await query(
    `SELECT c.*, p.name AS province_name
     FROM communes c
     JOIN provinces p ON p.id = c.province_id
     WHERE c.id = ?`,
    [id]
  );
  return rows[0] || null;
}

async function createCommune({ provinceId, name }) {
  const result = await query(
    'INSERT INTO communes (province_id, name) VALUES (?, ?)',
    [provinceId, name]
  );
  return findCommuneById(result.insertId);
}

async function updateCommune(id, { provinceId, name }) {
  await query('UPDATE communes SET province_id = ?, name = ? WHERE id = ?', [
    provinceId,
    name,
    id,
  ]);
  return findCommuneById(id);
}

async function deleteCommune(id) {
  const result = await query('DELETE FROM communes WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

// ---------- LOCALITES ----------

/**
 * Liste des localités avec filtres optionnels.
 * @param {{provinceId?: number, communeId?: number, search?: string,
 *          limit?: number, offset?: number}} [filters]
 */
async function findAllLocalities(filters = {}) {
  const { provinceId = null, communeId = null, search = null, limit = 50, offset = 0 } = filters;

  const where = [];
  const params = [];

  if (provinceId) {
    where.push('c.province_id = ?');
    params.push(provinceId);
  }
  if (communeId) {
    where.push('l.commune_id = ?');
    params.push(communeId);
  }
  if (search) {
    where.push('l.name LIKE ?');
    params.push(`%${search}%`);
  }

  const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  params.push(Number(limit), Number(offset));

  return query(
    `SELECT l.*, c.name AS commune_name, p.name AS province_name,
            c.province_id AS province_id
     FROM localities l
     JOIN communes c ON c.id = l.commune_id
     JOIN provinces p ON p.id = c.province_id
     ${whereClause}
     ORDER BY l.name
     LIMIT ? OFFSET ?`,
    params
  );
}

async function countLocalities({ provinceId = null, communeId = null, search = null } = {}) {
  const where = [];
  const params = [];

  if (provinceId) {
    where.push('c.province_id = ?');
    params.push(provinceId);
  }
  if (communeId) {
    where.push('l.commune_id = ?');
    params.push(communeId);
  }
  if (search) {
    where.push('l.name LIKE ?');
    params.push(`%${search}%`);
  }

  const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const rows = await query(
    `SELECT COUNT(*) AS total
     FROM localities l
     JOIN communes c ON c.id = l.commune_id
     ${whereClause}`,
    params
  );
  return rows[0].total;
}

async function findLocalityById(id) {
  const rows = await query(
    `SELECT l.*, c.name AS commune_name, p.name AS province_name,
            c.province_id AS province_id
     FROM localities l
     JOIN communes c ON c.id = l.commune_id
     JOIN provinces p ON p.id = c.province_id
     WHERE l.id = ?`,
    [id]
  );
  return rows[0] || null;
}

/** Recherche d'une localité par nom (partiel, insensible a la casse). */
async function searchLocalitiesByName(name, limit = 20) {
  return query(
    `SELECT l.*, c.name AS commune_name, p.name AS province_name,
            c.province_id AS province_id
     FROM localities l
     JOIN communes c ON c.id = l.commune_id
     JOIN provinces p ON p.id = c.province_id
     WHERE l.name LIKE ?
     ORDER BY
       CASE WHEN LOWER(l.name) = LOWER(?) THEN 0 ELSE 1 END,
       LENGTH(l.name), l.name
     LIMIT ?`,
    [`%${name}%`, name, Number(limit)]
  );
}

async function createLocality({ communeId, name, latitude, longitude, description = null }) {
  const result = await query(
    `INSERT INTO localities (commune_id, name, latitude, longitude, description)
     VALUES (?, ?, ?, ?, ?)`,
    [communeId, name, latitude, longitude, description]
  );
  return findLocalityById(result.insertId);
}

async function updateLocality(id, { communeId, name, latitude, longitude, description = null }) {
  await query(
    `UPDATE localities
     SET commune_id = ?, name = ?, latitude = ?, longitude = ?, description = ?
     WHERE id = ?`,
    [communeId, name, latitude, longitude, description, id]
  );
  return findLocalityById(id);
}

async function deleteLocality(id) {
  const result = await query('DELETE FROM localities WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

module.exports = {
  findAllProvinces,
  findProvinceById,
  findProvinceByName,
  createProvince,
  updateProvince,
  deleteProvince,
  findAllCommunes,
  findCommuneById,
  createCommune,
  updateCommune,
  deleteCommune,
  findAllLocalities,
  countLocalities,
  findLocalityById,
  searchLocalitiesByName,
  createLocality,
  updateLocality,
  deleteLocality,
};
