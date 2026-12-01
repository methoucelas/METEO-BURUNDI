'use strict';

/**
 * Script de creation de la base de donnees et de peuplement geographique.
 *
 * Usage :
 *   node scripts/seed.js            → schema + provinces + communes + localités + admin
 *   node scripts/seed.js --schema   → schema seul
 *
 * Les localités sont geocodees via l'API Open-Meteo Geocoding (coordonnees reelles
 * du chef-lieu de chaque commune). Un secours par capitale de province est prevu
 * si l'API ne retourne pas de resultat.
 */

require('dotenv').config();

const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

// ---------- DONNEES OFFICIELLES (reforme territoriale 2023, en vigueur 2025) ----------

const PROVINCES = [
  {
    name: 'Buhumuza',
    description:
      'Capitale : Cankuzo. Regroupe les anciennes provinces de Cankuzo, Muyinga et Ruyigi.',
    capital: { lat: -3.2167, lon: 30.1167 },
    communes: ['Butaganzwa', 'Butihinda', 'Cankuzo', 'Gisagara', 'Gisuru', 'Muyinga', 'Ruyigi'],
  },
  {
    name: 'Bujumbura',
    description:
      "Capitale : Bujumbura. Regroupe les anciennes provinces de Bubanza, Bujumbura Mairie, Bujumbura Rural, Cibitoke et des parties de Rumonge et Muramvya.",
    capital: { lat: -3.3767, lon: 29.3639 },
    communes: [
      'Bubanza',
      'Bukinanyana',
      'Cibitoke',
      'Isare',
      'Mpanda',
      'Mugere',
      'Mugina',
      'Muhuta',
      'Mukaza',
      'Ntahangwa',
      'Rwibaga',
    ],
  },
  {
    name: 'Burunga',
    description:
      'Capitale : Makamba. Regroupe les anciennes provinces de Bururi, Makamba, Rutana et trois communes de Rumonge.',
    capital: { lat: -4.1333, lon: 29.6 },
    communes: [
      'Bururi',
      'Makamba',
      'Matana',
      'Musongati',
      'Nyanza',
      'Rumonge',
      'Rutana',
    ],
  },
  {
    name: 'Butanyerera',
    description:
      'Capitale : Ngozi. Regroupe les anciennes provinces de Kayanza, Kirundo, Ngozi et des parties de Muramvya.',
    capital: { lat: -3.09, lon: 29.83 },
    communes: [
      'Busoni',
      'Kayanza',
      'Kiremba',
      'Kirundo',
      'Matongo',
      'Muhanga',
      'Ngozi',
      'Tangara',
    ],
  },
  {
    name: 'Gitega',
    description:
      'Capitale : Gitega (siege du gouvernement). Regroupe les anciennes provinces de Gitega, Karuzi, Mwaro et des parties de Muramvya.',
    capital: { lat: -3.426, lon: 29.924 },
    communes: [
      'Bugendana',
      'Gishubi',
      'Gitega',
      'Karusi',
      'Kiganda',
      'Muramvya',
      'Mwaro',
      'Nyabihanga',
      'Shombo',
    ],
  },
];

const ADMIN = {
  full_name: 'Administrateur Meteo-Burundi',
  email: 'admin@meteo-burundi.bi',
  password: process.env.SEED_ADMIN_PASSWORD || 'Admin@123',
  role: 'admin',
};

const DEMO_USER = {
  full_name: 'Utilisateur Démo',
  email: 'demo@meteo-burundi.bi',
  password: process.env.SEED_DEMO_PASSWORD || 'Demo@1234',
  role: 'user',
};

// ---------- OUTILS ----------

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Geocode un nom de commune via Open-Meteo Geocoding.
 * @returns {Promise<{lat: number, lon: number, label: string}|null>}
 */
async function geocode(name) {
  try {
    const url =
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}` +
      '&count=5&language=fr&format=json&countryCode=BI';
    const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) return null;
    const data = await response.json();
    const results = (data.results || []).filter(
      (r) => typeof r.latitude === 'number' && typeof r.longitude === 'number'
    );
    if (!results.length) return null;
    const best = results[0];
    return {
      lat: best.latitude,
      lon: best.longitude,
      label: `${best.name}${best.admin1 ? `, ${best.admin1}` : ''}`,
    };
  } catch (err) {
    console.warn(`   ⚠ Geocoding impossible pour "${name}" : ${err.message}`);
    return null;
  }
}

// ---------- SEED ----------

async function main() {
  const schemaOnly = process.argv.includes('--schema');

  // Connexion sans base (pour CREATE DATABASE)
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
    charset: 'utf8mb4',
  });

  console.log('📦 Création du schéma (schema.sql)...');
  const schemaPath = path.join(__dirname, '..', 'database', 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');

  // Idempotent : ignore les tables déjà présentes (ER_TABLE_EXISTS_ERROR = 1050)
  const statements = schemaSql
    .split('\n')
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n')
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);

  let created = 0;
  for (const statement of statements) {
    try {
      await connection.query(statement);
      created++;
    } catch (err) {
      if (err.errno === 1050 || err.errno === 1061) continue; // table/ index déjà existant
      throw err;
    }
  }
  console.log(`   ✅ Base "meteo_burundi" prête (${created} instructions exécutées)`);

  if (schemaOnly) {
    await connection.end();
    console.log('Terminé (--schema).');
    return;
  }

  await connection.query('USE meteo_burundi');

  // ---------- Provinces ----------
  console.log('\n🗺  Insertion des provinces...');
  let provinceCount = 0;
  for (const province of PROVINCES) {
    const [result] = await connection.query(
      'INSERT INTO provinces (name, description) VALUES (?, ?) ON DUPLICATE KEY UPDATE description = VALUES(description)',
      [province.name, province.description]
    );
    if (result.affectedRows > 0) provinceCount++;
  }
  const [provinceRows] = await connection.query('SELECT id, name FROM provinces');
  const provinceIdByName = Object.fromEntries(provinceRows.map((p) => [p.name, p.id]));
  console.log(`   ✅ ${provinceRows.length} provinces présentes`);

  // ---------- Communes ----------
  console.log('\n🏛  Insertion des communes...');
  let communeCount = 0;
  for (const province of PROVINCES) {
    const provinceId = provinceIdByName[province.name];
    for (const communeName of province.communes) {
      const [result] = await connection.query(
        'INSERT INTO communes (province_id, name) VALUES (?, ?) ON DUPLICATE KEY UPDATE province_id = VALUES(province_id)',
        [provinceId, communeName]
      );
      if (result.affectedRows > 0) communeCount++;
    }
  }
  const [communeRows] = await connection.query('SELECT id, name, province_id FROM communes');
  console.log(`   ✅ ${communeRows.length} communes présentes`);

  // ---------- Localités (geocodées) ----------
  const [localityCountRows] = await connection.query('SELECT COUNT(*) AS n FROM localities');
  if (localityCountRows[0].n > 0) {
    console.log(`\n📍 ${localityCountRows[0].n} localités déjà présentes — géocodage ignoré.`);
  } else {
    console.log('\n📍 Géocoding des chefs-lieux de commune (Open-Meteo Geocoding)...');
    const provinceById = Object.fromEntries(provinceRows.map((p) => [p.id, p.name]));
    let ok = 0;
    let fallback = 0;

    for (const commune of communeRows) {
      const province = PROVINCES.find((p) => p.name === provinceById[commune.province_id]);
      const geo = await geocode(commune.name);

      let latitude;
      let longitude;
      let description;

      if (geo) {
        latitude = geo.lat;
        longitude = geo.lon;
        description = `Chef-lieu de la commune de ${commune.name} (${geo.label})`;
        ok++;
      } else {
        latitude = province.capital.lat;
        longitude = province.capital.lon;
        description = `Chef-lieu de la commune de ${commune.name} — coordonnées approximatives (capitale de province)`;
        fallback++;
      }

      await connection.query(
        `INSERT INTO localities (commune_id, name, latitude, longitude, description)
         VALUES (?, ?, ?, ?, ?)`,
        [commune.id, commune.name, latitude, longitude, description]
      );
      process.stdout.write('.');
      await sleep(200);
    }
    console.log(`\n   ✅ ${ok} localités géocodées, ${fallback} en secours approximatif`);
  }

  // ---------- Utilisateurs (admin + demo) ----------
  console.log('\n👤 Création des comptes utilisateurs...');
  for (const account of [ADMIN, DEMO_USER]) {
    const hashedPassword = await bcrypt.hash(account.password, 10);
    await connection.query(
      `INSERT INTO users (full_name, email, password, role, status)
       VALUES (?, ?, ?, ?, 'active')
       ON DUPLICATE KEY UPDATE role = VALUES(role)`,
      [account.full_name, account.email, hashedPassword, account.role]
    );
    console.log(`   ✅ ${account.role} : ${account.email} / ${account.password}`);
  }

  // ---------- Resume ----------
  const [[{ n: provinces }]] = await connection.query('SELECT COUNT(*) AS n FROM provinces');
  const [[{ n: communes }]] = await connection.query('SELECT COUNT(*) AS n FROM communes');
  const [[{ n: localities }]] = await connection.query('SELECT COUNT(*) AS n FROM localities');
  const [[{ n: users }]] = await connection.query('SELECT COUNT(*) AS n FROM users');

  console.log('\n========== RÉSUMÉ ==========');
  console.log(`Provinces   : ${provinces}`);
  console.log(`Communes    : ${communes}`);
  console.log(`Localités   : ${localities}`);
  console.log(`Utilisateurs: ${users}`);
  console.log('============================');

  await connection.end();
}

main().catch((err) => {
  console.error('\n❌ Échec du seed :', err.message);
  process.exit(1);
});
