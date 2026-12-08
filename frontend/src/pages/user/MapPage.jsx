import { useState } from 'react';
import { Link } from 'react-router-dom';
import BurundiMap from '../../components/user/BurundiMap';
import GlassCard from '../../components/user/GlassCard';
import { useUserPrefs } from '../../context/UserPrefsContext';
import useMapCities from '../../hooks/useMapCities';
import { fmtNum, formatTemp } from '../../utils/format';

const LAYERS = ['Pluie', 'Température', 'Humidité', 'Vent'];

export default function MapPage() {
  const { unit } = useUserPrefs();
  const [layer, setLayer] = useState('Pluie');
  const [selectedId, setSelectedId] = useState('mukaza');

  const { data: cities, loading, error } = useMapCities();

  const sel = (cities || []).find((c) => c.id === selectedId) || (cities || [])[0];

  if (loading && !cities) {
    return (
      <GlassCard>
        <p className="u-muted">Chargement de la carte (météo réelle)…</p>
      </GlassCard>
    );
  }

  if (error && !cities) {
    return (
      <GlassCard>
        <strong className="u-card-title">Carte indisponible</strong>
        <p className="u-muted">{error}</p>
      </GlassCard>
    );
  }

  return (
    <>
      <div className="u-page-head">
        <h1>Carte météorologique</h1>
        <p>Valeurs actuelles pour les principales localités du Burundi.</p>
      </div>

      {/* Sélecteur de calques */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {LAYERS.map((l) => (
          <button
            key={l}
            type="button"
            className={l === layer ? 'u-btn sm' : 'u-btn outline sm'}
            aria-pressed={l === layer}
            onClick={() => setLayer(l)}
          >
            {l}
          </button>
        ))}
      </div>

      {/* Carte + panneau détail */}
      <div className="u-row gap-18">
        <GlassCard style={{ flex: '2 1 440px', padding: 16 }}>
          <BurundiMap
            cities={cities || []}
            mode="interactive"
            layer={layer}
            selectedId={selectedId}
            onSelect={(c) => setSelectedId(c.id)}
          />
          <div className="u-note">Carte schématique · coordonnées réelles des localités.</div>
        </GlassCard>

        <GlassCard variant="strong" style={{ flex: '1 1 240px', alignSelf: 'flex-start', padding: 24 }}>
          <h2>{sel?.name}</h2>
          <div className="u-meta" style={{ marginBottom: 8 }}>
            {sel?.label}
          </div>
          <div>
            Température : <b>{sel ? formatTemp(sel.t, unit) : '—'}</b>
          </div>
          <div>
            Pluie : <b>{fmtNum(sel?.r)} mm</b>
          </div>
          <div>
            Humidité : <b>{sel?.h ?? '—'} %</b>
          </div>
          <div>
            Vent : <b>{sel?.w ?? '—'} km/h</b>
          </div>
          <Link to="/user/previsions" className="u-btn block" style={{ marginTop: 6 }}>
            Voir les 7 jours
          </Link>
        </GlassCard>
      </div>
    </>
  );
}
