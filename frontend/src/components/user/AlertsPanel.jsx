import { useCallback, useEffect, useRef, useState } from 'react';
import { isAuthed, useUserPrefs } from '../../context/UserPrefsContext';
import { getAlerts } from '../../services/alertService';
import * as favoritesService from '../../services/favoritesService';
import { shortDate } from '../../utils/weather';

/**
 * Bouton d'alertes de la navbar + panneau déroulant.
 * Liste les anomalies climatiques (pluie, orage, vent, chaleur, froid…)
 * de la localité courante ET des localités favorites de l'utilisateur.
 * Données réelles : GET /alerts/locality/:id (public).
 */
export default function AlertsPanel() {
  const { locality, t } = useUserPrefs();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [groups, setGroups] = useState([]); // [{ target, alerts }]
  const wrapRef = useRef(null);

  /** Charge les alertes : localité courante + favoris (sans doublon). */
  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const targets = [];
      const seen = new Set();
      const push = (id, name, commune, tagKey) => {
        if (!id || seen.has(id)) return;
        seen.add(id);
        targets.push({ id, name, commune, tagKey });
      };

      if (locality) push(locality.id, locality.name, locality.commune, 'alerts.mine');

      // Favoris : uniquement si connecté (route protégée)
      if (isAuthed()) {
        try {
          const favs = await favoritesService.list();
          (favs || []).forEach((f) => push(f.locality_id, f.name, f.commune_name, 'alerts.fav'));
        } catch {
          /* favoris indisponibles : on garde la localité courante */
        }
      }

      if (!targets.length) {
        setGroups([]);
        return;
      }

      const results = await Promise.all(
        targets.map(async (tg) => {
          try {
            const r = await getAlerts(tg.id);
            return { target: tg, alerts: r?.alerts || [] };
          } catch {
            return { target: tg, alerts: [], failed: true };
          }
        })
      );
      setGroups(results);
    } catch (e) {
      setError(e.response?.data?.message || e.message || 'Erreur réseau');
    } finally {
      setLoading(false);
    }
  }, [locality]);

  // Badge : chargement au montage et à chaque changement de localité
  useEffect(() => {
    load();
  }, [load]);

  // Données fraîches à chaque ouverture du panneau
  useEffect(() => {
    if (open) load();
  }, [open, load]);

  // Fermeture : clic extérieur + touche Échap
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onDown);
    };
  }, [open]);

  const total = groups.reduce((n, g) => n + g.alerts.length, 0);

  return (
    <div className="u-alerts" ref={wrapRef}>
      <button
        type="button"
        className="u-nav-btn"
        aria-label={total ? t('alerts.badge', { n: total }) : t('alerts.region')}
        aria-expanded={open}
        aria-controls="u-alerts-pop"
        onClick={() => setOpen((o) => !o)}
      >
        {/* Triangle d'alerte (exclamation découpée en evenodd) */}
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="currentColor"
            fillRule="evenodd"
            d="M12 2.5 1 21h22L12 2.5zm-1 6.5h2v6h-2zm0 8h2v2h-2z"
          />
        </svg>
        {total > 0 && (
          <span className="u-alerts-badge" aria-hidden="true">
            {total > 9 ? '9+' : total}
          </span>
        )}
      </button>

      {open && (
        <div className="u-alerts-pop" id="u-alerts-pop" role="region" aria-label={t('alerts.region')}>
          <div className="pop-label">{t('alerts.title')}</div>

          {loading && !groups.length && (
            <div className="empty">{t('alerts.checking')}</div>
          )}
          {error && <div className="empty">{error}</div>}

          {!loading && !error && !groups.length && (
            <div className="empty">{t('alerts.none')}</div>
          )}

          {groups.map((g) => (
            <div key={g.target.id} className="u-alerts-group">
              <div className="u-alerts-place">
                <b>{g.target.name}</b>
                <small>
                  {t(g.target.tagKey)}
                  {g.target.commune ? ` · ${g.target.commune}` : ''}
                </small>
              </div>

              {g.failed && <div className="empty">{t('alerts.error')}</div>}
              {!g.failed && !g.alerts.length && (
                <div className="empty">{t('alerts.ok')}</div>
              )}

              {g.alerts.map((a, i) => (
                <div
                  key={`${a.type}-${a.alert_date}-${i}`}
                  className={`u-alerts-item ${a.severity}`}
                >
                  <span className={`u-alerts-sev ${a.severity}`}>
                    {t(`alerts.sev.${a.severity}`)}
                  </span>
                  <b>{a.title}</b>
                  <p>{a.message}</p>
                  <small>
                    {shortDate(a.alert_date)} ·{' '}
                    {a.period === 'now' ? t('alerts.now') : t('alerts.forecast')}
                  </small>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
