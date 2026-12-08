import { useState } from 'react';
import useFetch from '../../hooks/useFetch';
import { localitiesService } from '../../services/locationService';
import { analyzeWeather } from '../../services/weatherService';

export default function AIAnalysis() {
  const { data, error } = useFetch(localitiesService.list);
  const [id, setId] = useState('');
  const [result, setResult] = useState(null);
  const [raw, setRaw] = useState('');
  const [busy, setBusy] = useState(false);

  const analyze = async () => {
    setBusy(true);
    setResult(null);
    setRaw('');
    try {
      const res = await analyzeWeather(id);
      if (res?.analysis?.summary) {
        setResult(res);
      } else {
        // Forme inattendue : affichage brut plutôt que d'échouer
        setRaw(typeof res === 'string' ? res : JSON.stringify(res, null, 2));
      }
    } catch (e) {
      setRaw(`Erreur : ${e.response?.data?.message || e.message}`);
    } finally {
      setBusy(false);
    }
  };

  const a = result?.analysis;
  const m = a?.metrics;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Analyse météo</h1>
          <p className="muted">
            Moteur à seuils (rule-based) : analyse explicative à partir des prévisions réelles
            Open-Meteo — pas un modèle entraîné.
          </p>
        </div>
      </div>
      {error && <p className="error">{error}</p>}

      <div className="card form">
        <label>
          Localité
          <select value={id} onChange={(e) => setId(e.target.value)}>
            <option value="">-- Choisir --</option>
            {(data || []).map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </label>
        <div className="actions">
          <button className="btn" onClick={analyze} disabled={!id || busy}>
            {busy ? 'Analyse...' : 'Analyser'}
          </button>
        </div>
      </div>

      {result && a && (
        <>
          <div className="card">
            <h3> Résumé</h3>
            <p>{a.summary}</p>
            <p>
              <strong>Tendance :</strong> {a.rainfall_trend}
            </p>
            {result.fallback_note && <p className="error">{result.fallback_note}</p>}
            <small>
              Moteur : <strong>{result.engine}</strong> ·{' '}
              {result.confidence_score === null
                ? 'sans score de confiance (aucun modèle entraîné)'
                : `confiance ${result.confidence_score} %`}
              {result.persisted_id ? ` · analyse #${result.persisted_id} enregistrée` : ''}
            </small>
            <br />
            <small>{result.disclaimer}</small>
          </div>

          {m && (
            <div className="grid">
              <div className="card stat">
                <span> Cumul 7 jours</span>
                <strong>{m.total_rainfall_mm} mm</strong>
                <small>{m.rainy_days_count} jour(s) de pluie</small>
              </div>
              <div className="card stat">
                <span> Probabilité moyenne</span>
                <strong>{m.avg_rain_probability} %</strong>
                <small>sur {m.period_days} jours</small>
              </div>
              <div className="card stat">
                <span>Jours à risque</span>
                <strong>{m.high_risk_days_count}</strong>
                <small>{m.dry_days_count} jour(s) sec(s)</small>
              </div>
              <div className="card stat">
                <span> Températures</span>
                <strong>
                  {m.temperature_min} / {m.temperature_max} °C
                </strong>
                <small>min / max sur la période</small>
              </div>
            </div>
          )}

          {a.high_risk_days?.length > 0 && (
            <div className="card">
              <h3>Jours à risque</h3>
              <ul>
                {a.high_risk_days.map((d) => (
                  <li key={d.date}>
                    <strong>{d.date_fr}</strong> — {d.reasons.join(', ')}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="card">
            <h3> Recommandations</h3>
            <ul>
              {(a.recommendations || []).map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </div>

          {a.daily_assessments?.length > 0 && (
            <div className="card table-wrap">
              <h3>Évaluation jour par jour</h3>
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Niveau</th>
                    <th>Explication</th>
                    <th>Min</th>
                    <th>Max</th>
                    <th>Condition</th>
                  </tr>
                </thead>
                <tbody>
                  {a.daily_assessments.map((d) => (
                    <tr key={d.date}>
                      <td>{d.date_fr}</td>
                      <td>{d.level}</td>
                      <td>{d.explanation}</td>
                      <td>{d.temperature_min} °C</td>
                      <td>{d.temperature_max} °C</td>
                      <td>{d.weather_label}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {raw && <pre className="card result">{raw}</pre>}
    </>
  );
}
