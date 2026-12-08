/**
 * Points d'ancrage de la carte schématique du Burundi.
 * Ce sont de vraies localités du Burundi (coordonnées de la base) :
 *  - x/y   : position en % du cadre portrait (variante interactive)
 *  - sx/sy : coordonnées SVG du cadre 400×290 (variante aperçu)
 */
export const MAP_POINTS = [
  {
    id: 'mukaza',
    localityId: 16,
    name: 'Mukaza',
    latitude: -3.3767,
    longitude: 29.3639,
    x: 10,
    y: 28,
    sx: 105,
    sy: 115,
  },
  {
    id: 'ngozi',
    localityId: 32,
    name: 'Ngozi',
    latitude: -2.9075,
    longitude: 29.8306,
    x: 36,
    y: 8,
    sx: 165,
    sy: 65,
  },
  {
    id: 'muyinga',
    localityId: 6,
    name: 'Muyinga',
    latitude: -2.8451,
    longitude: 30.3414,
    x: 64,
    y: 24,
    sx: 255,
    sy: 90,
    labelBelow: true,
  },
  {
    id: 'gitega',
    localityId: 36,
    name: 'Gitega',
    latitude: -3.4271,
    longitude: 29.9246,
    x: 40,
    y: 43,
    sx: 185,
    sy: 135,
  },
  {
    id: 'makamba',
    localityId: 20,
    name: 'Makamba',
    latitude: -4.1348,
    longitude: 29.804,
    x: 27,
    y: 68,
    sx: 135,
    sy: 220,
  },
];

/** Points repris en cartes cliquables sur le tableau de bord. */
export const DASHBOARD_POINT_IDS = ['mukaza', 'gitega', 'ngozi'];
