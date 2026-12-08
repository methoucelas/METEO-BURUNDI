import useResource from './useResource';
import { getCurrentByCoords } from '../services/weatherService';
import { MAP_POINTS } from '../data/mapPoints';
import { kindOfCode } from '../utils/weather';

/**
 * Points de la carte avec leur météo actuelle réelle (5 appels en parallèle).
 * Chaque point : { id, name, x, y, sx, sy, kind, t, r, h, w, label }
 */
export default function useMapCities() {
  return useResource(async () => {
    const rows = await Promise.all(
      MAP_POINTS.map(async (p) => {
        try {
          const c = await getCurrentByCoords(p.latitude, p.longitude);
          return {
            ...p,
            kind: kindOfCode(c.weather_code, c.is_day),
            t: Math.round(c.temperature),
            r: Number(c.precipitation) || 0,
            h: c.humidity,
            w: Math.round(c.wind_speed),
            label: c.weather_label,
          };
        } catch {
          return { ...p, kind: 'eclaircies', t: null, r: 0, h: null, w: null, label: '—' };
        }
      })
    );
    return rows;
  }, []);
}
