import { useCallback, useEffect, useRef, useState } from 'react';
import { useUserPrefs } from '../../context/UserPrefsContext';
import { fmtNum, formatTemp } from '../../utils/format';
import SafeImg, { IMG_EMPTY } from '../SafeImg';

/**
 * Carte météo RÉELLE du Burundi (zéro dépendance) :
 *  - fond : tuiles OpenStreetMap (glisser = déplacer, boutons = zoomer)
 *  - overlay : radar de pluie en direct RainViewer (curseur temporel 2 h)
 *  - pins : localités avec valeurs météo réelles (couleur soleil / pluie)
 *
 * points : [{ id, name, latitude, longitude, kind, t, r, h, w }]
 * layer  : 'Pluie' | 'Température' | 'Humidité' | 'Vent' (valeur affichée)
 */
const OSM = (z, x, y) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
const RADAR = (host, path, z, x, y) => `${host}${path}/256/${z}/${x}/${y}/2/1_1.png`;
const FRAMES_URL = 'https://api.rainviewer.com/public/weather-maps.json';

const HOME = { lat: -3.42, lon: 29.9 }; // centre du Burundi
const MIN_Z = 6;
const MAX_Z = 10;
const T = 256; // taille d'une tuile

/* --- Projection Mercator (tuiles slippy) --- */
const lonToX = (lon, z) => ((lon + 180) / 360) * 2 ** z;
const latToY = (lat, z) => {
  const r = (lat * Math.PI) / 180;
  return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z;
};
const xToLon = (x, z) => (x / 2 ** z) * 360 - 180;
const yToLat = (y, z) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / 2 ** z))) * 180) / Math.PI;

const RAIN_KINDS = ['pluie', 'orage', 'bruine', 'neige'];
const SUN_KINDS = ['soleil', 'eclaircies', 'clair'];

const hhmm = (t) =>
  new Date(t * 1000).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

function layerValue(p, layer, unit) {
  switch (layer) {
    case 'Température':
      return formatTemp(p.t, unit);
    case 'Humidité':
      return p.h == null ? '—' : `${p.h} %`;
    case 'Vent':
      return p.w == null ? '—' : `${p.w} km/h`;
    case 'Pluie':
    default:
      return `${fmtNum(p.r)} mm`;
  }
}

export default function WeatherMap({ points = [], layer = 'Pluie', selectedId, onSelect }) {
  const { unit, t } = useUserPrefs();

  const wrapRef = useRef(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [center, setCenter] = useState(HOME);
  const [zoom, setZoom] = useState(8);
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef(null);

  // Radar RainViewer : liste des frames (10 min) + frame choisie
  const [radarHost, setRadarHost] = useState('');
  const [frames, setFrames] = useState([]);
  const [frameIdx, setFrameIdx] = useState(-1); // -1 = dernière frame
  const [radarOn, setRadarOn] = useState(true);

  /* Taille du cadre (tuiles à couvrir exactement le viewport) */
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* Frames de radar : au montage puis toutes les 5 min */
  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch(FRAMES_URL);
        const json = await res.json();
        if (!alive) return;
        const past = json?.radar?.past || [];
        if (json?.host) setRadarHost(json.host);
        setFrames(past);
        setFrameIdx((i) => (i < 0 || i >= past.length ? past.length - 1 : i));
      } catch {
        /* radar indisponible : la carte reste utilisable */
      }
    };
    load();
    const iv = setInterval(load, 300000);
    return () => {
      alive = false;
      clearInterval(iv);
    };
  }, []);

  /* --- Glisser-déplacer --- */
  const onPointerDown = useCallback(
    (e) => {
      if (e.target.closest('.u-wmap-controls, .u-wmap-radarctl, .u-wmap-legend, .u-wmap-attr, .u-pin')) {
        return;
      }
      dragRef.current = { x: e.clientX, y: e.clientY, tx: lonToX(center.lon, zoom), ty: latToY(center.lat, zoom) };
      setDragging(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    [center, zoom]
  );

  const onPointerMove = useCallback(
    (e) => {
      const d = dragRef.current;
      if (!d) return;
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      // bornes : on reste en Afrique de l'Est
      const lon = Math.max(24, Math.min(36, xToLon(d.tx - dx / T, zoom)));
      const lat = Math.max(-11, Math.min(7, yToLat(d.ty - dy / T, zoom)));
      setCenter({ lat, lon });
    },
    [zoom]
  );

  const endDrag = useCallback(() => {
    dragRef.current = null;
    setDragging(false);
  }, []);

  const zoomBy = (delta) => setZoom((z) => Math.max(MIN_Z, Math.min(MAX_Z, z + delta)));
  const recenter = () => {
    setCenter(HOME);
    setZoom(8);
  };

  if (!size.w || !size.h) {
    return <div className="u-wmap" ref={wrapRef} aria-label={t('map.title')} />;
  }

  /* --- Grille de tuiles couvrant le viewport --- */
  const tx = lonToX(center.lon, zoom);
  const ty = latToY(center.lat, zoom);
  const halfW = size.w / 2;
  const halfH = size.h / 2;
  const x0 = Math.floor(tx - halfW / T) - 1;
  const x1 = Math.ceil(tx + halfW / T) + 1;
  const y0 = Math.max(0, Math.floor(ty - halfH / T) - 1);
  const y1 = Math.min(2 ** zoom - 1, Math.ceil(ty + halfH / T) + 1);

  const tiles = [];
  for (let i = x0; i <= x1; i += 1) {
    for (let j = y0; j <= y1; j += 1) {
      tiles.push([i, j]);
    }
  }

  const frame = frames[frameIdx];
  const radarPath = radarHost && frame ? frame.path : '';

  return (
    <div
      ref={wrapRef}
      className={dragging ? 'u-wmap dragging' : 'u-wmap'}
      role="application"
      aria-label={t('map.dragHint')}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      {/* Fond : tuiles OpenStreetMap */}
      {tiles.map(([i, j]) => (
        <SafeImg
          key={`b-${zoom}-${i}-${j}`}
          className="u-wmap-tile"
          src={OSM(zoom, i, j)}
          fallback={IMG_EMPTY}
          alt=""
          draggable={false}
          style={{ left: (i - tx) * T + halfW, top: (j - ty) * T + halfH }}
        />
      ))}

      {/* Radar de pluie (superposition RainViewer) */}
      {radarOn &&
        radarPath &&
        tiles.map(([i, j]) => (
          <SafeImg
            key={`r-${zoom}-${i}-${j}-${frame.time}`}
            className="u-wmap-tile u-wmap-radar"
            src={RADAR(radarHost, radarPath, zoom, i, j)}
            fallback={IMG_EMPTY}
            alt=""
            draggable={false}
            style={{ left: (i - tx) * T + halfW, top: (j - ty) * T + halfH }}
          />
        ))}

      {/* Pins : localités réelles, valeur du calque choisi */}
      {points.map((p) => {
        if (p.latitude == null || p.longitude == null) return null;
        const mx = (lonToX(p.longitude, zoom) - tx) * T + halfW;
        const my = (latToY(p.latitude, zoom) - ty) * T + halfH;
        if (mx < -90 || mx > size.w + 90 || my < -70 || my > size.h + 70) return null;
        const kindCls = RAIN_KINDS.includes(p.kind) ? ' rain' : SUN_KINDS.includes(p.kind) ? ' sun' : '';
        const isSel = p.id === selectedId;
        return (
          <button
            key={p.id}
            type="button"
            className={`u-pin${isSel ? ' selected' : ''}${kindCls}`}
            style={{ left: mx, top: my }}
            onClick={() => onSelect && onSelect(p)}
            title={`${p.name} — ${p.label || ''}`}
          >
            <span>{p.name}</span>
            <span className="p-val">{layerValue(p, layer, unit)}</span>
          </button>
        );
      })}

      {/* Radar : activation + heure */}
      <div className="u-wmap-radarctl">
        <button
          type="button"
          className={radarOn ? '' : 'off'}
          aria-pressed={radarOn}
          onClick={() => setRadarOn((o) => !o)}
        >
          <span aria-hidden="true">🌧</span> {t('map.radar')}
        </button>
        {radarOn && frames.length > 1 && frame && (
          <>
            <input
              type="range"
              min={0}
              max={frames.length - 1}
              value={frameIdx}
              aria-label={t('map.radar')}
              onChange={(e) => setFrameIdx(Number(e.target.value))}
            />
            <span className="u-wmap-time">{hhmm(frame.time)}</span>
          </>
        )}
      </div>

      {/* Zoom / recentrer */}
      <div className="u-wmap-controls">
        <button type="button" aria-label={t('map.zoomIn')} onClick={() => zoomBy(1)}>
          +
        </button>
        <button type="button" aria-label={t('map.zoomOut')} onClick={() => zoomBy(-1)}>
          −
        </button>
        <button type="button" aria-label={t('map.recenter')} onClick={recenter} style={{ fontSize: '0.95rem' }}>
          ◎
        </button>
      </div>

      {/* Légende : zones de pluie / de soleil */}
      <div className="u-wmap-legend">
        <span>
          <i style={{ background: '#ffd866' }} /> {t('map.legendSun')}
        </span>
        <span>
          <i style={{ background: '#2aa8ff' }} /> {t('map.legendRain')}
        </span>
      </div>

      {/* Attribution obligatoire */}
      <div className="u-wmap-attr">
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
          © OpenStreetMap
        </a>{' '}
        ·{' '}
        <a href="https://rainviewer.com/" target="_blank" rel="noreferrer">
          Radar RainViewer
        </a>
      </div>
    </div>
  );
}
