import { useCallback, useEffect, useState } from 'react';
import useFetch from '../../hooks/useFetch';
import { localitiesService } from '../../services/locationService';
import { getForecast } from '../../services/weatherService';

// Prévisions 7 jours en lecture seule (source Open-Meteo, non modifiables)
export default function Forecasts() {
  const { data: localities, error: locError } = useFetch(localitiesService.list);
  const [id, setId] = useState('');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (localityId) => {
    if (!localityId) return;
    setLoading(true);
    setError('');
    try {
      setData(await getForecast(localityId));
    } catch (e) {
      setError(e.response?.data?.message || e.message);
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  // Sélection automatique de la première localité disponible
  useEffect(() => {
    if (!id && localities?.length) setId(String(localities[0].id));
  }, [localities, id]);

  useEffect(() => {
    load(id);
  }, [id, load]);

  const days = data?.forecast || [];

  return (
    <>
      <div className="page-head">
        <h1>Prévisions 7 jours</h1>
        <button className="btn" onClick={() => load(id)} disabled={loading || !id}>
          {loading ? 'Chargement...' : 'Actualiser'}
        </button>
      </div>
      <p>Source Open-Meteo — lecture seule (les prévisions ne sont pas modifiables).</p>

      {(locError || error) && <p className="error">{locError || error}</p>}

      <div className="card form">
        <label>
          Localité
          <select value={id} onChange={(e) => setId(e.target.value)}>
            <option value="">-- Choisir --</option>
            {(localities || []).map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {loading && <p>Chargement...</p>}

      {days.length > 0 && (
        <div className="card table-wrap">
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
