'use strict';

/**
 * Configuration et pool de connexion MySQL (mysql2/promise).
 */

const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'meteo_burundi',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  charset: 'utf8mb4',
  timezone: 'Z',
});

/**
 * Teste la connexion a la base de donnees.
 * @returns {Promise<void>}
 */
async function testConnection() {
  const connection = await pool.getConnection();
  try {
    await connection.ping();
  } finally {
    connection.release();
  }
}

/**
 * Execute une requete SELECT/INSERT/UPDATE/DELETE avec parametres lies.
 * @param {string} sql
 * @param {any[]} [params]
 * @returns {Promise<any>}
 */
async function query(sql, params = []) {
  const [rows] = await pool.execute(sql, params);
  return rows;
}

module.exports = { pool, query, testConnection };
