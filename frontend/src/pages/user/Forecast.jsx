import { useState } from 'react';
import BarChart from '../../components/user/charts/BarChart';
import DayCard from '../../components/user/DayCard';
import GlassCard from '../../components/user/GlassCard';
import { useUserPrefs } from '../../context/UserPrefsContext';
import useResource from '../../hooks/useResource';
import { getForecast } from '../../services/weatherService';
import { fmtNum, formatTemp, toUnit } from '../../utils/format';
import { dayName, dayShort, frDate, kindOfCode } from '../../utils/weather';

export default function Forecast() {
  const { locality, unit, loading: locLoading } = useUserPrefs();
  const id = locality?.id;

  const { data, error } = useResource(() => getForecast(id), [id]);
  const [i, setI] = useState(0);

  const days = data?.forecast || [];
  const sel = days[Math.min(i, Math.max(0, days.length - 1))];

  // Labels "Ven 6.4" (jour + cumul) comme la maquette
  const bars = days.map((d) => ({ d: `${dayShort(d.date)} ${fmtNum(d.expected_rainfall)}`, mm: d.expected_rainfall }));

  if (locLoading || (!data && !error)) {
    return (
      <GlassCard>
        <p className="u-muted">Chargement des prévisions réelles…</p>
      </GlassCard>
    );
  }

  if (error) {
    return (
      <GlassCard>
        <strong className="u-card-title">Prévisions indisponibles</strong>
        <p className="u-muted">{error}</p>
      </GlassCard>
    );
  }

  return (
    <>
      <div className="u-page-head">
        <h1>
          7 prochains jours · {locality?.name}
        </h1>
        <p>
          {locality?.commune} · {locality?.province}
        </p>
      </div>

      {/* Grille des 7 jours */}
      <div
        style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 12 }}
      >
        {days.map((d, idx) => (
          <DayCard
            key={d.date}
            day={dayShort(d.date)}
            kind={kindOfCode(d.weather_code)}
            max={toUnit(d.temperature_max, unit)}
            min={toUnit(d.temperature_min, unit)}
            pop={d.rain_probability}
            selected={idx === Math.min(i, days.length - 1)}
            onClick={() => setI(idx)}
          />
        ))}
      </div>

      {/* Détail du jour sélectionné */}
      {sel && (
        <GlassCard variant="strong" style={{ padding: 24 }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>
            {dayName(sel.date)} {frDate(sel.date)}
          </h2>
          <p style={{ margin: '8px 0 0' }}>
            Entre {formatTemp(sel.temperature_min, unit)} et {formatTemp(sel.temperature_max, unit)}.
            Probabilité de pluie {sel.rain_probability} %, cumul prévu{' '}
            {fmtNum(sel.expected_rainfall)} mm. Vent {fmtNum(sel.wind_speed)} km/h ·
            Humidité {sel.humidity} %. {sel.weather_label}.
          </p>
        </GlassCard>
      )}

      {/* Histogramme cumul de pluie */}
      <GlassCard>
        <h2 className="u-card-title">Cumul de pluie (mm)</h2>
        <BarChart data={bars} showValues={false} />
      </GlassCard>

      <div className="u-note">
        Données Open-Meteo · source : {data?.source || 'Open-Meteo'}. La fiabilité diminue pour les
        jours éloignés.
      </div>
    </>
  );
}
