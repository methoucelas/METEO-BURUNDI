import { useCallback, useEffect, useState } from 'react';
import useFetch from '../../hooks/useFetch';
import { localitiesService } from '../../services/locationService';
import { getAlerts } from '../../services/alertService';

export default function Alerts() {
  const { data: localities, error: locError } = useFetch(localitiesService.list);
  const [id, setId] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (localityId) => {
    if (!localityId) return;
    setLoading(true);
    setError('');
    try {
      setResult(await getAlerts(localityId));
    } catch (e) {
      setError(e.response?.data?.message || e.message);
      setResult(null);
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

  const alerts = result?.alerts || [];

  return (
    <>
      <div className="page-head">
        <h1>Alertes météo</h1>
        <button className="btn" onClick={() => load(id)} disabled={loading || !id}>
          {loading ? 'Vérification...' : 'Vérifier les alertes'}
        </button>
      </div>
      <p>
        Détection des mauvaises conditions (orage, pluie forte, vent violent, chaleur) sur les
        prévisions 7 jours — seuils configurables.
      </p>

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
        {result && (
          <label>
            Dernière vérification
            <input readOnly value={new Date(result.checked_at).toLocaleString('fr-FR')} />
          </label>
        )}
      </div>

      {loading && <p>Chargement...</p>}

      {result && (
        <>
          <div className="card">
            <h3>{alerts.length === 0 ? ' Aucune alerte' : ` ${alerts.length} alerte(s)`}</h3>
            <p>{result.summary}</p>
            <small className="muted">
              {result.locality.name} (commune de {result.locality.commune}, province{' '}
              {result.locality.province})
            </small>
          </div>

          {alerts.map((a, i) => (
            <div key={`${a.type}-${a.alert_date}-${i}`} className={`alert-item ${a.severity}`}>
              <h4>
                <span className={`badge ${a.severity}`}>{a.severity}</span> {a.title}
              </h4>
              <p>{a.message}</p>
              <small className="muted">
                {String(a.alert_date).slice(0, 10)} · {a.type} ·{' '}
                {a.period === 'now' ? 'en cours' : 'prévision'}
              </small>
            </div>
          ))}
        </>
      )}
    </>
  );
}
