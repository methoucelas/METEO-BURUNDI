import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import useFetch from '../../hooks/useFetch';
import { localitiesService } from '../../services/locationService';
import { getWeatherByLocality } from '../../services/weatherService';

export default function WeatherMonitoring() {
  const { data: localities, error: locError } = useFetch(localitiesService.list);
  const [searchParams, setSearchParams] = useSearchParams();
  const [id, setId] = useState(() => searchParams.get('locality') || '');
  const [weather, setWeather] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (localityId) => {
    if (!localityId) return;
    setLoading(true);
    setError('');
    try {
      setWeather(await getWeatherByLocality(localityId));
    } catch (e) {
      setError(e.response?.data?.message || e.message);
      setWeather(null);
    } finally {
      setLoading(false);
    }
  }, []);

  // Sélection automatique de la première localité disponible
  useEffect(() => {
    if (!id && localities?.length) setId(String(localities[0].id));
  }, [localities, id]);

  // Synchronisation avec l'URL (?locality=) — recherche globale du header
  useEffect(() => {
    const p = searchParams.get('locality');
    if (p && p !== id) setId(p);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  useEffect(() => {
    load(id);
  }, [id, load]);

  const c = weather?.current;
  const days = weather?.forecast || [];

  return (
    <>
      <div className="page-head">
        <h1>Surveillance météo</h1>
        <button className="btn" onClick={() => load(id)} disabled={loading || !id}>
          {loading ? 'Chargement...' : 'Actualiser'}
        </button>
      </div>

      {(locError || error) && <p className="error">{locError || error}</p>}

      <div className="card form">
        <label>
          Localité
          <select
            value={id}
            onChange={(e) => {
              setId(e.target.value);
              // Garde l'URL en cohérence (partageable)
              setSearchParams(
                e.target.value ? { locality: e.target.value } : {},
                { replace: true }
              );
            }}
          >
            <option value="">-- Choisir --</option>
            {(localities || []).map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </label>
        {weather && (
          <label>
            Source
            <input
              readOnly
              value={`${weather.source}${weather.stale ? ' (cache)' : ''}`}
            />
          </label>
        )}
      </div>

      {loading && <p>Chargement...</p>}

      {c && (
        <div className="grid">
          <div className="card stat">
            <span> Température</span>
            <strong>{c.temperature} °C</strong>
            <small>Ressenti {c.apparent_temperature} °C</small>
          </div>
          <div className="card stat">
            <span>Humidité</span>
            <strong>{c.humidity} %</strong>
            <small>
              Pluie {c.precipitation} mm (prob. {c.precipitation_probability} %)
            </small>
          </div>
          <div className="card stat">
            <span> Vent</span>
            <strong>{c.wind_speed} km/h</strong>
            <small>{c.wind_direction_label}</small>
          </div>
          <div className="card stat">
            <span> Condition</span>
            <strong style={{ fontSize: '1.1rem' }}>{c.weather_label}</strong>
            <small>Pression {c.pressure} hPa</small>
          </div>
        </div>
      )}

      {days.length > 0 && (
        <div className="card table-wrap">
          <h3>Prévisions 7 jours</h3>
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Min (°C)</th>
                <th>Max (°C)</th>
                <th>Pluie (mm)</th>
                <th>Probabilité</th>
                <th>Vent max</th>
                <th>Condition</th>
              </tr>
            </thead>
            <tbody>
              {days.map((d) => (
                <tr key={d.date}>
                  <td>{String(d.date).slice(0, 10)}</td>
                  <td>{d.temperature_min}</td>
                  <td>{d.temperature_max}</td>
                  <td>{d.expected_rainfall}</td>
                  <td>{d.rain_probability} %</td>
                  <td>{d.wind_speed} km/h</td>
                  <td>{d.weather_label}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
