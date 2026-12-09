# 🌦️ Météo Burundi

Application météo complète pour le **Burundi** : prévisions à 7 jours, alertes,
carte radar, analyses et notifications pour les 42 localités du pays — avec un
**espace utilisateur** et un **espace administrateur**.

- **Backend** : Node.js + Express 5 + MySQL (`backend/`)
- **Frontend** : React 18 + Vite (`frontend/`), thème verre sombre / clair, fr/en

---

## Prérequis

| Outil | Version |
|---|---|
| Node.js | ≥ 18 |
| MySQL | ≥ 8 |

---

## Démarrage rapide

### 1. Base de données

```bash
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS meteo_burundi CHARACTER SET utf8mb4;"
```

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env        # puis renseigner DB_PASSWORD et JWT_SECRET
npm run seed:schema         # crée les tables
npm run seed                # localités, comptes, données de démo
npm run dev                 # http://localhost:3000/api
```

### 3. Frontend

```bash
cd frontend
npm install
cp .env.example .env        # VITE_API_URL=http://localhost:3000/api
npm run dev                 # http://localhost:5173
```

### Comptes de démo (créés par le seed)

| Rôle | E-mail | Mot de passe |
|---|---|---|
| Admin | `admin@meteo-burundi.bi` | `Admin@123` |
| Utilisateur | `demo@meteo-burundi.bi` | `Demo@1234` |

> ⚠️ Ces mots de passe sont destinés au **développement uniquement**.
> En production : changez-les et régénérez `JWT_SECRET` (voir ci-dessous).

---

## Configuration (`backend/.env`)

Toutes les variables sont documentées dans [`backend/.env.example`](backend/.env.example).
Points sensibles :

- **`JWT_SECRET`** — obligatoire en production, ≥ 32 caractères, le serveur
  **refuse de démarrer** sans lui. Génération :
  ```bash
  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
  ```
- **`DB_PASSWORD`** — mot de passe MySQL.
- **`CORS_ORIGIN`** — origines autorisées (séparées par des virgules),
  ex. `https://meteo-burundi.bi`. `*` = développement uniquement.

Frontend : `VITE_API_URL` = URL de base de l'API
(`http://localhost:3000/api` en dev, `https://votre-domaine.bi/api` en prod).

---

## Commandes utiles

| Où | Commande | Rôle |
|---|---|---|
| `backend/` | `npm run dev` | Serveur API avec rechargement (nodemon) |
| `backend/` | `npm start` | Serveur API (production) |
| `backend/` | `npm run seed:schema` | Crée les tables |
| `backend/` | `npm run seed` | Remplit la base (42 localités, comptes) |
| `frontend/` | `npm run dev` | Serveur de dev Vite |
| `frontend/` | `npm run build` | Build de production (`dist/`) |
| `frontend/` | `node smoke.mjs` | Test de rendu SSR de 28 routes × 2 thèmes |

---

## Structure du projet

```
METEO-BURUNDI/
├── backend/
│   ├── server.js            # Point d'entrée Express
│   ├── config/              # Pool MySQL, connexion
│   ├── routes/              # /api/weather, /alerts, /auth, /admin, ...
│   ├── controllers/
│   ├── services/            # Open-Meteo, alertes, auth, analyse...
│   ├── middleware/          # JWT, rate-limit, erreurs, upload
│   ├── models/
│   ├── database/schema.sql  # Schéma MySQL
│   ├── scripts/seed.js      # Seed (localités + comptes)
│   └── uploads/avatars/     # Photos de profil (runtime, hors git)
└── frontend/
    ├── index.html
    ├── public/              # favicon, manifest
    └── src/
        ├── pages/admin/     # Espace administrateur (CRUD, stats)
        ├── pages/user/      # Espace utilisateur (12 pages + maquettes)
        ├── components/user/ # Carte météo (OSM + radar RainViewer)
        ├── i18n/            # Dictionnaire fr/en
        └── styles/user.css  # Thème verre sombre / clair
```

---

## API (aperçu)

Toutes les réponses sont enveloppées : `{ success, message, data, meta }`.

| Zone | Exemples de routes |
|---|---|
| Santé | `GET /api/health` (200 = OK, 503 = base inaccessible) |
| Météo | `GET /api/weather/locality/:id`, `/api/weather/current` |
| Alertes | `GET /api/alerts/locality/:id` |
| Notifications | `GET /api/notifications` (avec `meta.unread`) |
| Favoris | `GET/POST/DELETE /api/favorites` |
| Auth | `POST /api/auth/login`, `/register`, `GET /api/auth/me`, `DELETE /auth/me` (suppression de compte) |
| Admin | `GET /api/admin/stats`, `/api/admin/settings`, CRUD localités |

### Tâches de fond (scheduler)

Au démarrage, le serveur lance automatiquement (désactivable via `SCHEDULER=off`) :

- **Scan des notifications** toutes les 30 min (`NOTIF_SCAN_MINUTES`) : détecte les
  alertes météo des localités abonnées et génère les notifications (sans doublons) ;
- **Purge des observations** toutes les 24 h (`PURGE_HOURS`) : supprime
  `weather_observations` plus vieilles que `OBSERVATION_RETENTION_DAYS` (30 j par défaut).

L'arrêt du serveur (SIGINT/SIGTERM) est propre : tâches de fond arrêtées,
connexions HTTP puis pool MySQL fermés.

---

## Déploiement (checklist)

1. `NODE_ENV=production` + `JWT_SECRET` fort + `DB_PASSWORD` + `CORS_ORIGIN` réel
   (les origines sont **refusées par défaut en production** si `CORS_ORIGIN=*`).
2. `npm run build` dans `frontend/` → servir `dist/` (nginx) **ou** le faire
   servir par Express.
3. `npm start` dans `backend/` (PM2 ou service systemd recommandés).
4. Vérifier `GET /api/health` → `200` (monitoring / load balancer).
5. Sauvegarder la base régulièrement (`mysqldump meteo_burundi`).
6. Les uploads (`backend/uploads/avatars/`) doivent être **persistants**
   (volume dédié) — ils sont hors git.

---

## Licence

Projet propriétaire — tous droits réservés.
