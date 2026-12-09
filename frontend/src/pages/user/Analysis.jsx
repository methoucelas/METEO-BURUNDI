import AlertBanner from '../../components/user/AlertBanner';
import GlassCard from '../../components/user/GlassCard';
import AreaChart from '../../components/user/charts/AreaChart';
import DonutGauge from '../../components/user/charts/DonutGauge';
import { useUserPrefs } from '../../context/UserPrefsContext';
import useResource from '../../hooks/useResource';
import { analyzeWeather, getRainTrend } from '../../services/weatherService';
import { fmtNum } from '../../utils/format';
import { dayShort } from '../../utils/weather';

export default function Analysis() {
  const { locality, loading: locLoading } = useUserPrefs();
  const id = locality?.id;

  const { data, error, reload } = useResource(() => (id ? analyzeWeather(id) : null), [id]);
  const { data: trend } = useResource(() => (id ? getRainTrend(id) : null), [id]);

  const a = data?.analysis;
  const m = a?.metrics;
  const period = data?.forecast_period;

  // Confiance : score du modele s'il existe, sinon indice derive de la
  // tranche des probabilites (plus elles sont extremes, plus c'est tranche).
  const spread = m ? Math.abs(Number(m.avg_rain_probability) - 50) * 2 : null;
  const confidenceScore = a?.confidence_score ?? (spread != null ? spread : null);
  const confidenceLabel =
    confidenceScore == null
      ? 'moyenne'
      : confidenceScore >= 60
        ? 'élevée'
        : confidenceScore >= 30
          ? 'moyenne'
          : 'faible';

  // Facteurs expliqués à l'utilisateur (recommandations + métriques)
  const factors = [
    ...(Array.isArray(a?.recommendations) ? a.recommendations : []),
    m
      ? `Probabilité moyenne de pluie : ${fmtNum(m.avg_rain_probability)} % sur ${m.period_days} jours`
      : null,
    m ? `Cumul attendu : ${fmtNum(m.total_rainfall_mm)} mm` : null,
    m?.wettest_day
      ? `Jour le plus humide : ${m.wettest_day.date} (${fmtNum(m.wettest_day.rainfall_mm)} mm)`
      : null,
    a?.rainfall_trend || null,
  ].filter(Boolean);

  const chart = (a?.features || []).map((f) => ({
    s: dayShort(f.date),
    v: Number(f.expected_rainfall) || 0,
  }));

  if (locLoading || (!data && !error)) {
    return (
      <GlassCard>
        <p className="u-muted">Analyse en cours sur les prévisions réelles…</p>
      </GlassCard>
    );
  }

  if (error) {
    return (
      <>
        <div className="u-page-head">
          <h1>Analyse IA · {locality?.name}</h1>
        </div>
        <GlassCard>
          <strong className="u-card-title">Analyse indisponible</strong>
          <p className="u-muted">{error}</p>
          <button type="button" className="u-btn outline" onClick={reload}>
            Réessayer
          </button>
        </GlassCard>
      </>
    );
  }

  return (
    <>
      <div className="u-page-head">
        <h1>Analyse IA · {data?.locality?.name || locality?.name}</h1>
        <p>
          {period ? `Période analysée : ${period.start} → ${period.end}` : '7 prochains jours'} ·
          moteur {data?.engine}
        </p>
      </div>

      {/* Résumé de l'analyse */}
      {a?.summary && (
        <GlassCard variant="strong" style={{ padding: 24 }}>
          <strong className="u-card-title">Résumé</strong>
          <p style={{ margin: '6px 0 0', lineHeight: 1.7 }}>{a.summary}</p>
          {a.rainfall_trend && (
            <p className="u-note" style={{ marginTop: 8 }}>
              Tendance : {a.rainfall_trend}
            </p>
          )}
        </GlassCard>
      )}

      {/* Jauge de probabilité + facteurs */}
      <div className="u-grid-2">
        <GlassCard variant="soft" style={{ textAlign: 'center', alignItems: 'center', padding: 24 }}>
          <h2 className="u-card-title">Risque de pluie sur 7 jours</h2>
          <DonutGauge
            size={200}
            value={m?.avg_rain_probability ?? 0}
            label={`${fmtNum(m?.avg_rain_probability ?? 0)} %`}
            center={`${fmtNum(m?.avg_rain_probability ?? 0)} %`}
            sub={
              m
                ? `${m.high_risk_days_count} jour(s) à risque · ${m.rainy_days_count} jour(s) de pluie`
                : undefined
            }
            track="#FFC233"
            stroke={18}
            fontSize={40}
          />
          <div
            className="u-note"
            title={
              a?.confidence_score != null
                ? 'Score fourni par le modèle'
                : 'Indice calculé à partir de la tranché des probabilités de pluie'
            }
            style={{ marginTop: 6 }}
          >
            Confiance : <b>{confidenceLabel}</b>
          </div>
        </GlassCard>

        <GlassCard style={{ padding: 24 }}>
          <h2 className="u-card-title">Pourquoi ?</h2>
          <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 2.2 }}>
            {factors.length ? (
              factors.map((f, i) => <li key={`${i}-${f}`}>{f}</li>)
            ) : (
              <li>Aucun facteur particulier détecté sur la période.</li>
            )}
          </ul>
        </GlassCard>
      </div>

      {/* Jours à risque */}
      {Array.isArray(a?.high_risk_days) && a.high_risk_days.length > 0 && (
        <GlassCard>
          <h2 className="u-card-title">Jours à risque élevé</h2>
          <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 2 }}>
            {a.high_risk_days.map((d) => (
              <li key={d.date}>
                <b>{d.date_fr}</b> — {(d.reasons || []).join(', ')}
              </li>
            ))}
          </ul>
        </GlassCard>
      )}

      {/* Tendance de la pluie */}
      <GlassCard>
        <h2 className="u-card-title">Pluie attendue sur la période (mm)</h2>
        <AreaChart data={chart} />
      </GlassCard>

      {/* Tendance sur 4 semaines (reels Open-Meteo, 4 dernieres semaines) */}
      {Array.isArray(trend?.weeks) && trend.weeks.length === 4 && (
        <GlassCard>
          <div className="u-between">
            <h2 className="u-card-title" style={{ margin: 0 }}>
              Tendance de la pluie sur 4 semaines
            </h2>
            <span className="u-note" style={{ margin: 0 }}>
              {trend.trend?.text}
            </span>
          </div>
          <AreaChart
            data={trend.weeks.map((w) => ({ s: w.label, v: w.mm }))}
          />
          <div className="u-note" style={{ textAlign: 'center' }}>
            Cumul par semaine · {trend.weeks[0]?.start} → {trend.weeks[3]?.end} · source{' '}
            {trend.source}
          </div>
        </GlassCard>
      )}

      {/* Avertissement */}
      <AlertBanner>{data?.disclaimer}</AlertBanner>
    </>
  );
}
