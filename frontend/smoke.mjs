/**
 * Test de rendu SSR de TOUTES les routes (vite ssrLoadModule + renderToString).
 * Vérifie qu'aucune page ne plante au rendu — sans dépendance supplémentaire.
 * Passe 1 : thème sombre / français (visiteur) — Passe 2 : thème clair / anglais (admin).
 * Usage : node smoke.mjs   (depuis frontend/)
 */
import { createServer } from 'vite';
import { createElement as h } from 'react';
import { renderToPipeableStream } from 'react-dom/server';
import { Writable } from 'node:stream';
import { MemoryRouter } from 'react-router-dom';

/* localStorage minimal (initialisation des contextes au rendu) */
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  clear: () => store.clear(),
};

const ROUTES = [
  '/',
  '/user',
  '/user/tableau-de-bord',
  '/user/localites',
  '/user/previsions',
  '/user/carte',
  '/user/analyse-ia',
  '/user/favoris',
  '/user/assistant',
  '/user/notifications',
  '/user/profil',
  '/user/parametres',
  '/admin/login',
  '/admin',
  '/admin/users',
  '/admin/provinces',
  '/admin/communes',
  '/admin/localities',
  '/admin/weather',
  '/admin/forecasts',
  '/admin/ai',
  '/admin/alerts',
  '/admin/notifications',
  '/admin/chat',
  '/admin/history',
  '/admin/profile',
  '/admin/settings',
  '/route-inconnue',
];

const server = await createServer({
  root: process.cwd(),
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
});

const { default: AppRoutes } = await server.ssrLoadModule('/src/routes/AppRoutes.jsx');
const { AuthProvider } = await server.ssrLoadModule('/src/context/AuthContext.jsx');
const { UserPrefsProvider } = await server.ssrLoadModule('/src/context/UserPrefsContext.jsx');

/**
 * Rendu SSR complet : renderToPipeableStream + onAllReady attend la
 * resolution des routes React.lazy avant de considerer le rendu reussi.
 */
const render = (route) =>
  new Promise((resolve, reject) => {
    const tree = h(
      MemoryRouter,
      { initialEntries: [route] },
      h(
        AuthProvider,
        null,
        h(UserPrefsProvider, null, h(AppRoutes))
      )
    );

    let settled = false;
    const finish = (fn, arg) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      fn(arg);
    };

    const timer = setTimeout(
      () => finish(reject, new Error('Délai dépassé pendant le rendu (route lazy)')),
      15000
    );

    try {
      const { pipe } = renderToPipeableStream(tree, {
        onAllReady() {
          const chunks = [];
          const sink = new Writable({
            write(chunk, _enc, cb) {
              chunks.push(chunk);
              cb();
            },
            final(cb) {
              finish(resolve, Buffer.concat(chunks).toString('utf8'));
              cb();
            },
          });
          pipe(sink);
        },
        onError(err) {
          finish(reject, err);
        },
      });
    } catch (err) {
      finish(reject, err);
    }
  });

const PASSES = [
  { name: 'sombre/fr', theme: 'dark', lang: 'fr', authed: false },
  { name: 'clair/en', theme: 'light', lang: 'en', authed: true },
];

let failed = 0;
let total = 0;

for (const p of PASSES) {
  store.clear();
  store.set('meteo.theme', p.theme);
  store.set('meteo.lang', p.lang);
  if (p.authed) {
    store.set('token', 'smoke-token');
    store.set(
      'user',
      JSON.stringify({ id: 1, full_name: 'Test Admin', email: 'test@meteo-burundi.bi', role: 'admin' })
    );
  }
  for (const route of ROUTES) {
    total += 1;
    try {
      await render(route);
      console.log(`OK   [${p.name}] ${route}`);
    } catch (e) {
      failed += 1;
      console.log(`FAIL [${p.name}] ${route}`);
      console.log(`     ${e.message}`);
    }
  }
}

await server.close();
console.log('');
console.log(failed ? `${failed} échec(s) sur ${total}` : `Toutes les routes se rendent sans erreur (${total} rendus).`);
process.exit(failed ? 1 : 0);
