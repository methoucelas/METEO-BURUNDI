import { useCallback, useEffect, useState } from 'react';
import useFetch from '../../hooks/useFetch';
import { localitiesService } from '../../services/locationService';
import { getObservations, getAnalyses } from '../../services/weatherService';

/** analysis_result est stocke en JSON string : on le parse proprement. */
function parseResult(raw) {
  if (!raw) return {};
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return { summary: String(raw) };
  }
}

export default function History() {
  const { data: localities, error: locError } = useFetch(localitiesService.list);
  const [id, setId] = useState('');
  const [obs, setObs] = useState(null);
  const [analyses, setAnalyses] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (localityId) => {
    if (!localityId) return;
    setLoading(true);
    setError('');
    try {
      const [o, a] = await Promise.all([
        getObservations(localityId),
        getAnalyses(localityId),
      ]);
      setObs(o);
      setAnalyses(a);
    } catch (e) {
      setError(e.response?.data?.message || e.message);
      setObs(null);
      setAnalyses(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!id && localities?.length) setId(String(localities[0].id));
  }, [localities, id]);

  useEffect(() => {
    load(id);
  }, [id, load]);

  const observations = obs?.observations || [];
  const rows = analyses?.analyses || [];

  return (
    <>
      <div className="page-head">
        <h1>Historique</h1>
        <button className="btn" onClick={() => load(id)} disabled={loading || !id}>
          {loading ? 'Chargement...' : 'Rafraîchir'}
        </button>
      </div>
      <p>Observations météo enregistrées et analyses passées (conservées en base).</p>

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
        {obs?.locality && (
          <label>
            Dernière donnée
            <input
              readOnly
              value={
                observations[0]
                  ? new Date(observations[0].observation_time).toLocaleString('fr-FR')
                  : '—'
              }
            />
          </label>
        )}
      </div>

      {loading && <p>Chargement...</p>}

      {!loading && (
        <>
          <div className="grid">
            <div className="card stat">
              <span> Observations</span>
              <strong>{observations.length}</strong>
              <small>en base pour cette localité</small>
            </div>
            <div className="card stat">
              <span> Analyses</span>
              <strong>{rows.length}</strong>
              <small>analyses météo enregistrées</small>
            </div>
          </div>

          <div className="card table-wrap">
            <h3> Analyses passées</h3>
            {rows.length === 0 ? (
              <p className="muted">
                Aucune analyse enregistrée — lancez-en une depuis la page « Analyse IA ».
              </p>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Période</th>
                    <th>Tendance</th>
                    <th>Résumé</th>
                    <th>Moteur</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((a) => {
                    const parsed = parseResult(a.analysis_result);
                    return (
                      <tr key={a.id}>
                        <td>{new Date(a.created_at).toLocaleString('fr-FR')}</td>
                        <td>
                          {a.analysis_start ? String(a.analysis_start).slice(0, 10) : '—'} →{' '}
                          {a.analysis_end ? String(a.analysis_end).slice(0, 10) : '—'}
                        </td>
                        <td>{a.rainfall_trend || parsed.rainfall_trend || '—'}</td>
                        <td>{parsed.summary || '—'}</td>
                        <td>
                          {a.model_name || '—'}
                          {a.confidence_score === null && (
                            <div className="muted">sans score de confiance</div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          <div className="card table-wrap">
            <h3>🌡️ Observations</h3>
            {observations.length === 0 ? (
              <p className="muted">Aucune observation enregistrée pour l'instant.</p>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Heure</th>
                    <th>Température</th>
                    <th>Humidité</th>
                    <th>Pluie</th>
                    <th>Vent</th>
                    <th>Source</th>
                  </tr>
                </thead>
                <tbody>
                  {observations.map((o, i) => (
                    <tr key={`${o.observation_time}-${i}`}>
                      <td>{new Date(o.observation_time).toLocaleString('fr-FR')}</td>
                      <td>{o.temperature} °C</td>
                      <td>{o.humidity} %</td>
                      <td>{o.rainfall ?? '—'} mm</td>
                      <td>{o.wind_speed} km/h</td>
                      <td>{o.data_source}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </>
  );
}
