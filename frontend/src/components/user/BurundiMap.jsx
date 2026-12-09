/**
 * Carte schématique du Burundi (SVG) — Accueil + page Carte interactive.
 * Variante "preview" : cercles colorés + labels (accueil, cadre 400×290).
 * Variante "interactive" : pins cliquables en position % (cadre portrait 520×620).
 *
 * cities : [{ id, name, kind, t, r, h, w, x, y }] (x/y en % du cadre)
 */
import { fmtNum } from '../../utils/format';
import WeatherIcon from './WeatherIcon';

const OUTLINE = 'M120 30L190 45 260 12 320 40 300 90 345 120 270 175 235 225 165 285 120 282 95 225 85 160 55 90Z';

/** Contour du cadre portrait 520×620 (variante interactive, maquette 05) */
const OUTLINE_TALL =
  'M150 50L260 90 360 25 440 75 420 175 480 235 380 350 330 460 230 590 160 590 120 460 100 320 60 170Z';

function layerValue(city, layer) {
  switch (layer) {
    case 'Température':
      return `${city.t}°C`;
    case 'Humidité':
      return `${city.h} %`;
    case 'Vent':
      return `${city.w} km/h`;
    case 'Pluie':
    default:
      return `${fmtNum(city.r)} mm`;
  }
}

export default function BurundiMap({
  cities = [],
  mode = 'preview',
  layer = 'Pluie',
  selectedId,
  onSelect,
}) {
  if (mode === 'preview') {
    // Reprend l'aperçu de l'accueil : fond carte + cercles + labels en SVG
    return (
      <svg viewBox="0 0 400 290" className="u-chart" role="img" aria-label="Carte schématique du Burundi">
        <path d={OUTLINE} fill="rgba(255,255,255,.45)" />
        {cities.map((c) => {
          const rainy = c.r > 0.5;
          const cx = c.sx ?? 60 + (c.x / 100) * 300;
          const cy = c.sy ?? 20 + (c.y / 100) * 250;
          const lx = c.labelBelow ? cx - 10 : cx + 13;
          const ly = c.labelBelow ? cy + 24 : cy + 4;
          return (
            <g key={c.id} fill="#1D2F3D" fontSize="13" fontWeight="700">
              <circle cx={cx} cy={cy} r="9" fill={rainy ? '#2A8FE0' : '#E89A00'} />
              <text x={lx} y={ly}>
                {c.name}
              </text>
            </g>
          );
        })}
      </svg>
    );
  }

  // Variante interactive : cadre portrait 520×620 + pins HTML cliquables
  return (
    <div className="u-map u-map-tall">
      <svg viewBox="0 0 520 620" preserveAspectRatio="none" role="img" aria-label="Carte interactive du Burundi">
        <path d={OUTLINE_TALL} fill="rgba(255,255,255,.28)" stroke="currentColor" strokeWidth="2" />
      </svg>
      {cities.map((c) => (
        <button
          key={c.id}
          type="button"
          className={selectedId === c.id ? 'u-pin selected' : 'u-pin'}
          style={{ left: `${c.x}%`, top: `${c.y}%` }}
          onClick={() => onSelect?.(c)}
          aria-pressed={selectedId === c.id}
        >
          <WeatherIcon kind={c.kind} size={36} />
          <b>{c.name}</b>
          <span className="p-val">{layerValue(c, layer)}</span>
        </button>
      ))}
    </div>
  );
}
