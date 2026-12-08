/** Formats numériques (français) partagés par l'espace utilisateur. */

/** Nombre au format français : 1.4 → "1,4". */
export function fmtNum(n) {
  if (n == null || n === '' || Number.isNaN(Number(n))) return '—';
  return String(n).replace('.', ',');
}

/** Température Celsius → "23°" selon l'unité choisie (°C / °F). */
export function formatTemp(c, unit = '°C') {
  if (c == null || Number.isNaN(Number(c))) return '—';
  const v = unit === '°F' ? Math.round((Number(c) * 9) / 5 + 32) : Math.round(Number(c));
  return `${v}°`;
}

/** Arrondi propre (valeur affichée seule, sans unité). */
export function round1(n) {
  if (n == null || Number.isNaN(Number(n))) return '—';
  return String(Math.round(Number(n) * 10) / 10).replace('.', ',');
}

/** Convertit une température Celsius en nombre arrondi selon l'unité. */
export function toUnit(c, unit = '°C') {
  if (c == null || Number.isNaN(Number(c))) return null;
  return unit === '°F' ? Math.round((Number(c) * 9) / 5 + 32) : Math.round(Number(c));
}
