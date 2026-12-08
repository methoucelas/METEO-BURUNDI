import { NavLink, useNavigate } from 'react-router-dom';
import AlertBanner from '../../components/user/AlertBanner';
import BurundiMap from '../../components/user/BurundiMap';
import DayCard from '../../components/user/DayCard';
import GlassCard from '../../components/user/GlassCard';
import WeatherIcon from '../../components/user/WeatherIcon';
import DonutGauge from '../../components/user/charts/DonutGauge';
import SunArc from '../../components/user/charts/SunArc';
import { useUserPrefs } from '../../context/UserPrefsContext';
import useMapCities from '../../hooks/useMapCities';
import useResource from '../../hooks/useResource';
import { getAlerts } from '../../services/alertService';
import { getWeatherByLocality } from '../../services/weatherService';
import { fmtNum, formatTemp, toUnit } from '../../utils/format';
import { dayName, dayShort, kindOfCode, sunTimes, toMinutes } from '../../utils/weather';

export default function Accueil() {
  const navigate = useNavigate();
  const { locality, unit, loading: locLoading } = useUserPrefs();

  const id = locality?.id;
  const { data: w, error } = useResource(() => (id ? getWeatherByLocality(id) : null), [id]);
  const { data: al } = useResource(() => (id ? getAlerts(id) : Promise.resolve(null)), [id]);
  const { data: cities } = useMapCities();

  const c = w?.current;
  const today = w?.today;
  const forecast = w?.forecast || [];

  // Soleil : calculé pour les coordonnées réelles de la localité
  const sun = w?.locality ? sunTimes(w.locality.latitude, w.locality.longitude) : null;

  const now = toMinutes(c?.time?.slice(11, 16));
  const sunProgress = sun
    ? Math.max(0, Math.min(1, (now - toMinutes(sun.sunrise)) / Math.max(1, toMinutes(sun.sunset) - toMinutes(sun.sunrise))))
    : 0;

  // Résumé du jour / de la nuit à partir des 4 périodes réelles
  const periods = today?.periods || [];
  const dayPeriod = periods.reduce(
    (best, p) => (best == null || p.temperature_max > best.temperature_max ? p : best),
    null
  );
  const nightPeriod = periods.reduce(
    (best, p) => (best == null || p.temperature_min < best.temperature_min ? p : best),
    null
  );

  // Bande de 6 jours (les 6 prochains, aujourd'hui compris dans le détail)
  const strip = forecast.slice(0, 6);

  // Planning : répartition pluie / sec sur les 7 jours réels
  const wet = forecast.filter((d) => d.rain_probability >= 50 || d.expected_rainfall > 0.2).length;
  const dry = Math.max(0, forecast.length - wet);
  const avgMax = forecast.length
    ? Math.round(forecast.reduce((s, d) => s + d.temperature_max, 0) / forecast.length)
    : null;
  const avgMin = forecast.length
    ? Math.round(forecast.reduce((s, d) => s + d.temperature_min, 0) / forecast.length)
    : null;

  const alert = al?.alerts?.[0];
  const alertText = alert ? `${alert.title} — ${alert.message}` : al?.summary;

  if (locLoading || (!w && !error)) {
    return (
      <>
        <h1 className="u-sr-only">Accueil — Météo Burundi</h1>
        <GlassCard>
          <p className="u-muted">Chargement de la météo réelle…</p>
        </GlassCard>
      </>
    );
  }

  if (error) {
    return (
      <>
        <h1 className="u-sr-only">Accueil — Météo Burundi</h1>
        <GlassCard>
          <strong className="u-card-title">Météo indisponible</strong>
          <p className="u-muted">{error}</p>
        </GlassCard>
      </>
    );
  }

  return (
    <>
      <h1 className="u-sr-only">Accueil — Météo Burundi</h1>

      {/* Onglets Aujourd'hui / Demain / 7 jours */}
      <div className="u-tabs">
        <NavLink to="/user/tableau-de-bord">Aujourd’hui</NavLink>
        <NavLink to="/user/previsions">Demain</NavLink>
        <NavLink to="/user/previsions" className="active">
          7 prochains jours
        </NavLink>
      </div>

      {/* Météo du jour + bande 6 jours + prévision du jour */}
      <div className="u-row">
        <GlassCard variant="strong" style={{ flex: '1 1 220px' }}>
          <div className="u-between">
            <strong>{dayName(c?.time)}</strong>
            <span>{c?.time?.slice(11, 16)}</span>
          </div>
          <div className="u-weather-hero">
            <span className="u-temp-lg">{formatTemp(c?.temperature, unit)}</span>
            <WeatherIcon kind={kindOfCode(c?.weather_code, c?.is_day)} size={84} />
          </div>
          <div className="u-meta">
            Ressenti {formatTemp(c?.apparent_temperature, unit)} · Humidité {c?.humidity ?? '—'} %<br />
            Vent {c?.wind_direction_label} {Math.round(c?.wind_speed ?? 0)} km/h · Pluie{' '}
            {fmtNum(c?.precipitation)} mm
            <br />
            {sun ? (
              <>
                Lever {sun.sunrise} · Coucher {sun.sunset}
              </>
            ) : (
              <>{c?.weather_label}</>
            )}
          </div>
        </GlassCard>

        {strip.map((d) => (
          <DayCard
            key={d.date}
            day={dayShort(d.date)}
            kind={kindOfCode(d.weather_code)}
            max={toUnit(d.temperature_max, unit)}
            pop={d.rain_probability}
            onClick={() => navigate('/user/previsions')}
          />
        ))}

        <GlassCard style={{ flex: '1 1 210px' }}>
          <strong style={{ fontSize: '0.95rem' }}>Prévision du jour</strong>
          <div className="u-row" style={{ gap: 10 }}>
            <WeatherIcon kind={kindOfCode(dayPeriod?.weather_code, true)} size={40} />
            <div className="u-meta">
              <b>Journée</b>
              <br />
              {dayPeriod
                ? `${dayPeriod.weather_label}. Maximale ${formatTemp(dayPeriod.temperature_max, unit)}.`
                : '—'}
            </div>
          </div>
          <div className="u-row" style={{ gap: 10 }}>
            <WeatherIcon kind="lune" size={40} />
            <div className="u-meta">
              <b>Nuit</b>
              <br />
              {nightPeriod
                ? `${nightPeriod.weather_label}. Minimale ${formatTemp(nightPeriod.temperature_min, unit)}.`
                : '—'}
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Alerte météo réelle */}
      {alertText && (
        <AlertBanner action="Gérer mes alertes" to="/user/parametres">
          {alertText}
        </AlertBanner>
      )}

      {/* Carte du Burundi + Soleil / Pluie sur 7 jours */}
      <div className="u-row gap-18">
        <NavLink to="/user/carte" className="u-card" style={{ flex: '1 1 360px' }}>
          <strong className="u-card-title">Carte du Burundi</strong>
          <BurundiMap cities={cities || []} mode="preview" />
        </NavLink>

        <GlassCard className="u-grow-2">
          <div className="u-row-22">
            <div className="u-col" style={{ flex: '1 1 280px' }}>
              <strong className="u-card-title">Soleil et lune</strong>
              {sun ? (
                <>
                  <div className="u-sunrow">
                    <div>
                      <b>Lever</b>
                      {sun.sunrise}
                    </div>
                    <SunArc progress={sunProgress} center={sun.dayLength} />
                    <div>
                      <b>Coucher</b>
                      {sun.sunset}
                    </div>
                  </div>
                  <div className="u-note">
                    Durée du jour : {sun.dayLength} · heure locale du Burundi.
                  </div>
                </>
              ) : (
                <div className="u-note">Lever et coucher indisponibles pour cette localité.</div>
              )}
            </div>

            <div className="u-center" style={{ flex: '1 1 200px' }}>
              <strong className="u-card-title" style={{ alignSelf: 'flex-start' }}>
                Pluie sur 7 jours
              </strong>
              <DonutGauge
                size={150}
                segments={[
                  { v: wet, c: '#2AA8FF' },
                  { v: dry, c: '#FFC233' },
                ]}
                center={`${forecast.length} j`}
                label={`${wet} jours de pluie, ${dry} jours secs`}
              />
              <div className="u-note" style={{ textAlign: 'center', fontSize: '0.81rem' }}>
                Jaune : {dry} jours secs · Bleu : {wet} jours de pluie
                <br />
                Max. moyenne {avgMax ?? '—'}° · Min. moyenne {avgMin ?? '—'}°
              </div>
            </div>
          </div>
        </GlassCard>
      </div>

      <div className="u-note">
        Données Open-Meteo en temps réel pour {locality?.name} · carte schématique du Burundi.
      </div>
    </>
  );
}
