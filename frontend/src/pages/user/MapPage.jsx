import { useState } from 'react';
import { Link } from 'react-router-dom';
import GlassCard from '../../components/user/GlassCard';
import WeatherMap from '../../components/user/WeatherMap';
import { useUserPrefs } from '../../context/UserPrefsContext';
import useMapCities from '../../hooks/useMapCities';
import { fmtNum, formatTemp } from '../../utils/format';

/** Calques : la valeur affichée sur les pins change, le radar reste en overlay. */
const LAYERS = [
  { key: 'Pluie', labelKey: 'map.rain' },
  { key: 'Température', labelKey: 'map.temp' },
  { key: 'Humidité', labelKey: 'map.humidity' },
  { key: 'Vent', labelKey: 'map.wind' },
];

export default function MapPage() {
  const { unit, t } = useUserPrefs();
  const [layer, setLayer] = useState('Pluie');
  const [selectedId, setSelectedId] = useState('mukaza');

  const { data: cities, loading, error } = useMapCities();

  const sel = (cities || []).find((c) => c.id === selectedId) || (cities || [])[0];

  if (loading && !cities) {
    return (
      <GlassCard>
        <p className="u-muted">{t('map.loading')}</p>
      </GlassCard>
    );
  }

  if (error && !cities) {
    return (
      <GlassCard>
        <strong className="u-card-title">{t('map.unavailable')}</strong>
        <p className="u-muted">{error}</p>
      </GlassCard>
    );
  }

  return (
    <>
      <div className="u-page-head">
        <h1>{t('map.title')}</h1>
        <p>{t('map.subtitle')}</p>
      </div>

      {/* Sélecteur de calques */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {LAYERS.map((l) => (
          <button
            key={l.key}
            type="button"
            className={l.key === layer ? 'u-btn sm' : 'u-btn outline sm'}
            aria-pressed={l.key === layer}
            onClick={() => setLayer(l.key)}
          >
            {t(l.labelKey)}
          </button>
        ))}
      </div>

      {/* Carte réelle + panneau détail */}
      <div className="u-row gap-18">
        <GlassCard style={{ flex: '2 1 440px', padding: 16, gap: 10 }}>
          <WeatherMap
            points={cities || []}
            layer={layer}
            selectedId={selectedId}
            onSelect={(c) => setSelectedId(c.id)}
          />
          <div className="u-note">
            {t('map.note')} · {t('map.dragHint')}.
          </div>
        </GlassCard>

        <GlassCard variant="strong" style={{ flex: '1 1 240px', alignSelf: 'flex-start', padding: 24 }}>
          <h2>{sel?.name}</h2>
          <div className="u-meta" style={{ marginBottom: 8 }}>
            {sel?.label}
          </div>
          <div>
            {t('map.temp')} : <b>{sel ? formatTemp(sel.t, unit) : '—'}</b>
          </div>
          <div>
            {t('map.rain')} : <b>{fmtNum(sel?.r)} mm</b>
          </div>
          <div>
            {t('map.humidity')} : <b>{sel?.h ?? '—'} %</b>
          </div>
          <div>
            {t('map.wind')} : <b>{sel?.w ?? '—'} km/h</b>
          </div>
          <Link to="/user/previsions" className="u-btn block" style={{ marginTop: 6 }}>
            {t('map.week7')}
          </Link>
        </GlassCard>
      </div>
    </>
  );
}
