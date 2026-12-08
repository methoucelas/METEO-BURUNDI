import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable from '../../components/user/DataTable';
import FormField from '../../components/user/FormField';
import GlassCard from '../../components/user/GlassCard';
import StatCard from '../../components/user/StatCard';
import WeatherIcon from '../../components/user/WeatherIcon';
import { isAuthed, useUserPrefs } from '../../context/UserPrefsContext';
import useResource from '../../hooks/useResource';
import * as favoritesService from '../../services/favoritesService';
import { getCurrentByCoords, getWeatherByLocality } from '../../services/weatherService';
import { fmtNum, formatTemp } from '../../utils/format';
import { dayShort, kindOfCode, shortDate } from '../../utils/weather';

/** Cherche une localité par nom (localité, commune ou province) — insensible à la casse. */
function resolveLocality(name, localities) {
  if (!name) return null;
  const q = String(name).toLowerCase();
  return (
    localities.find((l) => l.name.toLowerCase() === q) ||
    localities.find((l) => l.commune.toLowerCase() === q) ||
    localities.find((l) => l.province.toLowerCase() === q) ||
    localities.find((l) => l.name.toLowerCase().includes(q)) ||
    null
  );
}

const COLUMNS = [
  { key: 'name', label: 'Localité' },
  { key: 't', label: 'Température', render: (r) => (r.t == null ? '—' : `${r.t}°`) },
  { key: 'mm', label: 'Pluie', render: (r) => `${fmtNum(r.mm)} mm` },
  { key: 'sky', label: 'Ciel' },
];

export default function Locality() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const nomParam = params.get('nom');
  const { localities, locality: selected, provinces, communesOf, localitiesOf, unit, loading } =
    useUserPrefs();

  const [chain, setChain] = useState(null);
  const [favError, setFavError] = useState('');

  // Résout la chaîne province → commune → localité (?nom= ou localité sélectionnée)
  useEffect(() => {
    if (!localities.length) return;
    const target = (nomParam && resolveLocality(nomParam, localities)) || selected;
    if (!target) return;
    setChain({ province: target.province, commune: target.commune, id: target.id });
  }, [localities, nomParam, selected]);

  const id = chain?.id;
  const { data: w, error } = useResource(() => (id ? getWeatherByLocality(id) : null), [id]);

  // Localités voisines (même province) avec leur météo actuelle
  const { data: neighbors } = useResource(async () => {
    if (!chain || !localities.length) return [];
    const same = localities.filter((l) => l.province === chain.province && l.id !== chain.id);
    const picks = same.slice(0, 4);
    const rows = await Promise.all(
      picks.map(async (l) => {
        try {
          const c = await getCurrentByCoords(l.latitude, l.longitude);
          return {
            name: l.name,
            t: Math.round(c.temperature),
            mm: c.precipitation ?? 0,
            sky: c.weather_label,
          };
        } catch {
          return { name: l.name, t: null, mm: 0, sky: '—' };
        }
      })
    );
    return rows;
  }, [chain?.province, chain?.id, localities.length]);

  // Favoris de l'utilisateur (nécessite une session)
  const authed = isAuthed();
  const { data: favs, reload: reloadFavs } = useResource(
    () => (authed ? favoritesService.list() : Promise.resolve([])),
    [authed]
  );
  const isFav = (favs || []).some((f) => f.locality_id === id);

  const toggleFav = async () => {
    if (!authed) {
      navigate('/admin/login');
      return;
    }
    setFavError('');
    try {
      if (isFav) await favoritesService.remove(id);
      else await favoritesService.add(id);
      reloadFavs();
    } catch (e) {
      setFavError(e.response?.data?.message || e.message);
    }
  };

  const onProvince = (e) => {
    const p = e.target.value;
    const l = localitiesOf(p, communesOf(p)[0])[0];
    if (l) setChain({ province: l.province, commune: l.commune, id: l.id });
  };

  const onCommune = (e) => {
    const c = e.target.value;
    const l = localitiesOf(chain.province, c)[0];
    if (l) setChain({ province: l.province, commune: l.commune, id: l.id });
  };

  const current = w?.current;
  const kpis = [
    { label: 'Humidité', value: current?.humidity ?? '—', unit: '%' },
    { label: 'Précipitations', value: fmtNum(current?.precipitation), unit: 'mm' },
    { label: 'Vent', value: current ? Math.round(current.wind_speed) : '—', unit: 'km/h' },
    { label: 'Pression', value: current ? Math.round(current.pressure) : '—', unit: 'hPa' },
  ];

  // Prévisions de pluie : aujourd'hui → 7 jours (forecast renvoyé par /weather/locality)
  const rainDays = (w?.forecast || []).slice(0, 7);
  const maxRain = Math.max(...rainDays.map((d) => d.expected_rainfall ?? 0), 1);

  if (loading && !chain) {
    return (
      <GlassCard>
        <p className="u-muted">Chargement des localités…</p>
      </GlassCard>
    );
  }

  return (
    <>
      <div className="u-page-head">
        <h1>Météo par province, commune et localité</h1>
      </div>

      {/* Filtres cascade (données réelles) */}
      <GlassCard
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: 14,
          flexDirection: 'unset',
        }}
      >
        <FormField label="Province">
          <select value={chain?.province || ''} onChange={onProvince}>
            {provinces.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </FormField>
        <FormField label="Commune">
          <select value={chain?.commune || ''} onChange={onCommune}>
            {communesOf(chain?.province || '').map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </FormField>
        <FormField label="Localité">
          <select
            value={chain?.id ?? ''}
            onChange={(e) => {
              const l = localities.find((x) => x.id === Number(e.target.value));
              if (l) setChain({ province: l.province, commune: l.commune, id: l.id });
            }}
          >
            {localitiesOf(chain?.province || '', chain?.commune || '').map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </FormField>
      </GlassCard>

      {error && (
        <GlassCard>
          <strong className="u-card-title">Météo indisponible</strong>
          <p className="u-muted">{error}</p>
        </GlassCard>
      )}

      {/* Résultat */}
      {w && (
        <GlassCard
          variant="strong"
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 20,
            padding: 26,
          }}
        >
          <div>
            <div>
              {chain?.province} › {chain?.commune} › {w.locality?.name}
            </div>
            <div className="u-temp-xl">{formatTemp(current?.temperature, unit)}</div>
            <div>
              {current?.weather_label} · ressenti {formatTemp(current?.apparent_temperature, unit)}
            </div>
          </div>
          <WeatherIcon kind={kindOfCode(current?.weather_code, current?.is_day)} size={140} />
          <div className="u-col" style={{ alignItems: 'stretch', minWidth: 220 }}>
            <button
              type="button"
              className={isFav ? 'u-btn' : 'u-btn outline'}
              style={{ minHeight: 48, borderRadius: 24 }}
              aria-pressed={isFav}
              onClick={toggleFav}
            >
              {isFav ? 'Ajoutée aux favoris' : 'Ajouter aux favoris'}
            </button>
            {favError && (
              <span className="u-note" role="alert">
                {favError}
              </span>
            )}
            {!authed && (
              <span className="u-note">Connectez-vous pour enregistrer vos favoris.</span>
            )}
          </div>
        </GlassCard>
      )}

      {/* KPI */}
      <div className="u-grid-kpi">
        {kpis.map((k) => (
          <StatCard key={k.label} label={k.label} value={k.value} unit={k.unit} />
        ))}
      </div>

      {/* Prévisions de pluie — 7 jours (à partir d'aujourd'hui) */}
      {rainDays.length > 0 && (
        <GlassCard>
          <h2 className="u-card-title">Prévisions de pluie · 7 jours</h2>
          <p className="u-note" style={{ marginTop: 4 }}>
            À partir d'aujourd'hui jusqu'à 7 jours · {chain?.commune}
          </p>
          <div className="u-rain-week">
            {rainDays.map((d) => (
              <div key={d.date} className={d.rain_risk ? 'u-rain-day risk' : 'u-rain-day'}>
                <strong className="r-name">{dayShort(d.date)}</strong>
                <span className="r-date">{shortDate(d.date)}</span>
                <WeatherIcon kind={kindOfCode(d.weather_code)} size={42} />
                <span className="r-pop">{d.rain_probability ?? '—'} % pluie</span>
                <span className="r-mm">{fmtNum(d.expected_rainfall)} mm</span>
                <span
                  className="r-bar"
                  aria-hidden="true"
                  style={{
                    width: `${Math.min(100, Math.round(((d.expected_rainfall ?? 0) / maxRain) * 100))}%`,
                  }}
                />
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* Localités voisines */}
      <GlassCard>
        <h2 className="u-card-title">Localités voisines · {chain?.province}</h2>
        <DataTable columns={COLUMNS} rows={neighbors || []} rowKey={(r) => r.name} />
      </GlassCard>

      <div className="u-note">Données Open-Meteo en temps réel.</div>
    </>
  );
}
