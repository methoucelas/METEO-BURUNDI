import { useNavigate } from 'react-router-dom';
import AlertBanner from '../../components/user/AlertBanner';
import GlassCard from '../../components/user/GlassCard';
import StatCard from '../../components/user/StatCard';
import WeatherIcon from '../../components/user/WeatherIcon';
import LineChart from '../../components/user/charts/LineChart';
import { useAuth } from '../../context/AuthContext';
import { useUserPrefs } from '../../context/UserPrefsContext';
import useMapCities from '../../hooks/useMapCities';
import useResource from '../../hooks/useResource';
import { DASHBOARD_POINT_IDS } from '../../data/mapPoints';
import { getAlerts } from '../../services/alertService';
import { getWeatherByLocality } from '../../services/weatherService';
import { fmtNum, formatTemp, toUnit } from '../../utils/format';
import { kindOfCode } from '../../utils/weather';

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { locality, localityLabel, unit, loading: locLoading } = useUserPrefs();

  const id = locality?.id;
  const { data: w, error } = useResource(() => (id ? getWeatherByLocality(id) : null), [id]);
  const { data: al } = useResource(() => (id ? getAlerts(id) : Promise.resolve(null)), [id]);
  const { data: cities } = useMapCities();

  const c = w?.current;
  const firstName = (user?.full_name || 'à vous').split(' ')[0];

  // Courbe « heure par heure » → températures des 4 périodes réelles du jour
  const curve = (w?.today?.periods || []).map((p) => ({
    h: p.label.replace('Après-midi', 'Après'),
    t: toUnit((p.temperature_min + p.temperature_max) / 2, unit),
  }));

  const kpis = [
    { label: 'Humidité', value: c?.humidity ?? '—', unit: '%' },
    { label: 'Pluie du jour', value: fmtNum(w?.today?.precipitation_total), unit: 'mm' },
    { label: 'Vent', value: c ? Math.round(c.wind_speed) : '—', unit: 'km/h' },
    { label: 'Pression', value: c ? Math.round(c.pressure) : '—', unit: 'hPa' },
  ];

  const dashCities = (cities || []).filter((city) => DASHBOARD_POINT_IDS.includes(city.id));

  const alert = al?.alerts?.[0];
  const alertText = alert ? `${alert.title} — ${alert.message}` : al?.summary;

  if (locLoading || (!w && !error)) {
    return (
      <GlassCard>
        <p className="u-muted">Chargement de la météo réelle…</p>
      </GlassCard>
    );
  }

  if (error) {
    return (
      <GlassCard>
        <strong className="u-card-title">Météo indisponible</strong>
        <p className="u-muted">{error}</p>
      </GlassCard>
    );
  }

  return (
    <>
      <div className="u-page-head">
        <h1>Bonjour, {firstName}</h1>
        <p>
          Localité sélectionnée : <b>{localityLabel}</b>
        </p>
      </div>

      {alertText && <AlertBanner>{alertText}</AlertBanner>}

      {/* Carte météo principale + KPI */}
      <div className="u-row" style={{ gap: 18 }}>
        <GlassCard variant="strong" style={{ flex: '1 1 300px' }}>
          <div className="u-weather-hero">
            <div>
              <b>{locality?.name}</b>
              <div className="u-meta">
                {locality?.commune} · {locality?.province}
              </div>
              <div className="u-temp-xl">{formatTemp(c?.temperature, unit)}</div>
              {c?.weather_label}
            </div>
            <WeatherIcon kind={kindOfCode(c?.weather_code, c?.is_day)} size={130} />
          </div>
        </GlassCard>

        <div className="u-grid-kpi" style={{ flex: '2 1 400px' }}>
          {kpis.map((k) => (
            <StatCard key={k.label} label={k.label} value={k.value} unit={k.unit} />
          ))}
        </div>
      </div>

      {/* Courbe de température du jour (périodes réelles) */}
      <GlassCard>
        <h2 className="u-card-title">Température aujourd’hui</h2>
        {curve.length ? (
          <LineChart data={curve} />
        ) : (
          <p className="u-muted">Courbe indisponible.</p>
        )}
      </GlassCard>

      {/* Cartes-villes cliquables */}
      <div className="u-grid-3">
        {dashCities.map((city) => (
          <button
            key={city.id}
            type="button"
            className="u-card soft"
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              cursor: 'pointer',
              border: 0,
              color: 'inherit',
              font: 'inherit',
              textAlign: 'left',
            }}
            onClick={() => navigate(`/user/localites?nom=${encodeURIComponent(city.name)}`)}
          >
            <span>
              <b>{city.name}</b>
              <br />
              {city.t != null ? `${city.t}°` : '—'} · {city.label}
            </span>
            <WeatherIcon kind={city.kind} size={64} />
          </button>
        ))}
      </div>

      <div className="u-note">
        Données Open-Meteo en temps réel · source : {w?.source || 'Open-Meteo'}
      </div>
    </>
  );
}
