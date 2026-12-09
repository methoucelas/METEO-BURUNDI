/**
 * Aides météo : catégories backend → icônes maison, dates en français,
 * et calcul du lever/coucher du soleil (algorithme du lever de soleil).
 */

const DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const DAYS_SHORT = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
const MONTHS = [
  'janvier',
  'février',
  'mars',
  'avril',
  'mai',
  'juin',
  'juillet',
  'août',
  'septembre',
  'octobre',
  'novembre',
  'décembre',
];

const TZ = 'Africa/Bujumbura';

function parse(iso) {
  if (!iso) return null;
  const d = new Date(String(iso).length <= 10 ? `${String(iso).slice(0, 10)}T12:00:00` : iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** "2026-12-07" → "Lun" */
export function dayShort(iso) {
  const d = parse(iso);
  return d ? DAYS_SHORT[d.getDay()] : '';
}

/** "2026-12-07T17:45" → "lundi" */
export function dayName(iso) {
  const d = parse(iso);
  return d ? DAYS[d.getDay()] : '';
}

/** "2026-12-07" → "lundi 7 décembre" */
export function frDate(iso) {
  const d = parse(iso);
  if (!d) return String(iso || '');
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

/** "2026-12-07" → "7 déc." (libellé court pour les graphiques) */
export function shortDate(iso) {
  const d = parse(iso);
  if (!d) return String(iso || '');
  return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 4)}.`;
}

/** Nom du mois courant : "décembre" */
export function currentMonth(date = new Date()) {
  return MONTHS[date.getMonth()];
}

/**
 * Catégorie backend → type d'icône SVG de la maquette.
 * clair | nuageux | brouillard | pluie | neige | orage | inconnu
 * kinds : soleil | eclaircies | nuage | pluie | orage | lune
 */
export function kindOf(category, isDay = true) {
  const cat = String(category || 'inconnu').toLowerCase();
  if (!isDay && (cat === 'clair' || cat === 'nuageux' || cat === 'inconnu')) return 'lune';
  switch (cat) {
    case 'clair':
      return 'soleil';
    case 'nuageux':
      return 'eclaircies';
    case 'brouillard':
      return 'nuage';
    case 'pluie':
      return 'pluie';
    case 'neige':
      return 'pluie';
    case 'orage':
      return 'orage';
    default:
      return 'eclaircies';
  }
}

/** Code météo Open-Meteo → type d'icône (plus fin que la catégorie). */
export function kindOfCode(code, isDay = true) {
  const c = Number(code);
  if (Number.isNaN(c)) return kindOf('inconnu', isDay);
  if (c <= 1) return isDay ? 'soleil' : 'lune';
  if (c === 2) return 'eclaircies';
  if (c === 3 || c === 45 || c === 48) return 'nuage';
  if (c >= 71 && c <= 77) return 'pluie';
  if (c >= 95) return 'orage';
  if (c >= 51) return 'pluie';
  return 'eclaircies';
}

/* ------------------------------------------------------------------ */
/*  Lever / coucher du soleil                                          */
/* ------------------------------------------------------------------ */

const RAD = Math.PI / 180;

function formatInBurundi(date) {
  return new Intl.DateTimeFormat('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: TZ,
  }).format(date);
}

/**
 * Lever et coucher du soleil pour des coordonnées (Wikipedia — sunrise equation).
 * @returns {{ sunrise: string, sunset: string, dayLength: string } | null}
 */
export function sunTimes(latitude, longitude, date = new Date()) {
  if (latitude == null || longitude == null || latitude === '' || longitude === '') return null;
  const lat = Number(latitude);
  const lon = Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  if (Math.abs(lat) > 89) return null;

  try {
    const julian = date.getTime() / 86400000 + 2440587.5;
    const n = Math.ceil(julian - 2451545.0 + 0.0008);
    const jStar = n - lon / 360;

    const meanAnomaly = ((357.5291 + 0.98560028 * jStar) % 360) * RAD;
    const centre =
      (1.9148 * Math.sin(meanAnomaly) +
        0.02 * Math.sin(2 * meanAnomaly) +
        0.0003 * Math.sin(3 * meanAnomaly)) *
      RAD;
    const longitudeSun =
      (((meanAnomaly / RAD) + centre / RAD + 180 + 102.9372) % 360) * RAD;

    const transit =
      2451545.0 + jStar + 0.0053 * Math.sin(meanAnomaly) - 0.0069 * Math.sin(2 * longitudeSun);

    const declination = Math.asin(Math.sin(longitudeSun) * Math.sin(23.44 * RAD));
    const phi = lat * RAD;
    const cosOmega =
      (Math.sin(-0.833 * RAD) - Math.sin(phi) * Math.sin(declination)) /
      (Math.cos(phi) * Math.cos(declination));

    if (cosOmega > 1 || cosOmega < -1) return null; // jour polaire / nuit polaire

    const omega = Math.acos(cosOmega) / RAD;
    const rise = (transit - omega / 360 - 2440587.5) * 86400000;
    const set = (transit + omega / 360 - 2440587.5) * 86400000;

    const sunrise = new Date(rise);
    const sunset = new Date(set);
    if (Number.isNaN(sunrise.getTime()) || Number.isNaN(sunset.getTime())) return null;

    const minutes = Math.max(0, Math.round((set - rise) / 60000));
    const dayLength = `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`;

    return {
      sunrise: formatInBurundi(sunrise),
      sunset: formatInBurundi(sunset),
      dayLength,
    };
  } catch {
    return null;
  }
}

/**
 * Lever et coucher de la LUNE (approximation astronomique standard) :
 * le lever lune décale d'environ 50,5 min par jour d'âge de la lune
 * par rapport au lever soleil ; le coucher est ~12 h 25 après le lever.
 * Précision de quelques minutes — suffisant pour l'affichage.
 *
 * @returns {{ moonrise: string, moonset: string, ageDays: number, phaseLabel: string } | null}
 */
export function moonTimes(latitude, longitude, date = new Date()) {
  const sun = sunTimes(latitude, longitude, date);
  if (!sun) return null;

  try {
    const SYNODIC = 29.530588853; // cycle lunaire (jours)
    const REF_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14); // nouvelle lune de référence
    const age =
      ((((date.getTime() - REF_NEW_MOON) / 86400000) % SYNODIC) + SYNODIC) % SYNODIC;

    const offset = Math.round(age * 50.5); // décalage moyen du lever lunaire
    const rise = toMinutes(sun.sunrise) + offset;
    const set = rise + 12 * 60 + 25; // durée moyenne lever → coucher lunaire

    const fmt = (min) => {
      const t = ((min % 1440) + 1440) % 1440;
      const h = Math.floor(t / 60);
      const m = t % 60;
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    };

    // Phase approximative à partir de l'âge
    const phaseLabel =
      age < 1.85
        ? 'Nouvelle lune'
        : age < 7.4
          ? 'Premier croissant'
          : age < 9.3
            ? 'Premier quartier'
            : age < 14.8
              ? 'Lune gibbeuse croissante'
              : age < 16.6
                ? 'Pleine lune'
                : age < 22.1
                  ? 'Lune gibbeuse décroissante'
                  : age < 24.1
                    ? 'Dernier quartier'
                    : 'Dernier croissant';

    return {
      moonrise: fmt(rise),
      moonset: fmt(set),
      ageDays: Math.round(age * 10) / 10,
      phaseLabel,
    };
  } catch {
    return null;
  }
}

/** Heure "17:45" → minutes depuis minuit. */
export function toMinutes(hhmm) {
  if (!hhmm) return 0;
  const [h, m] = String(hhmm).split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}
