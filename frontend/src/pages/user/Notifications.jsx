import { Link } from 'react-router-dom';
import GlassCard from '../../components/user/GlassCard';
import { isAuthed } from '../../context/UserPrefsContext';
import useResource from '../../hooks/useResource';
import {
  list as listNotifications,
  markAllRead,
  markRead,
  scan,
} from '../../services/notificationService';

const SEVERITY = {
  danger: { label: 'Grave', cls: 'u-notif danger' },
  warning: { label: 'Attention', cls: 'u-notif warning' },
  info: { label: 'Information', cls: 'u-notif info' },
};

/** Notifications (alertes météo) de l'utilisateur connecté. */
export default function Notifications() {
  const authed = isAuthed();

  const { data, loading, error, reload } = useResource(async () => {
    if (!authed) return { items: [], meta: {}, authed: false };
    const res = await listNotifications({ limit: 30 });
    return { items: res.items || [], meta: res.meta || {}, authed: true };
  }, [authed]);

  const run = async (action) => {
    try {
      await action();
      reload();
    } catch (e) {
      if (e.response?.status === 401) window.location.assign('/admin/login');
    }
  };

  if (!authed) {
    return (
      <>
        <div className="u-page-head">
          <h1>Notifications</h1>
        </div>
        <GlassCard variant="strong" style={{ padding: 26 }}>
          <strong className="u-card-title">Connectez-vous pour voir vos alertes</strong>
          <p className="u-muted">
            Les alertes météo de vos localités favorites s’affichent ici.
          </p>
          <Link to="/admin/login" className="u-btn" style={{ marginTop: 8 }}>
            Se connecter
          </Link>
        </GlassCard>
      </>
    );
  }

  if (loading && !data) {
    return (
      <GlassCard>
        <p className="u-muted">Chargement des notifications…</p>
      </GlassCard>
    );
  }

  if (error && !data) {
    return (
      <GlassCard>
        <strong className="u-card-title">Notifications indisponibles</strong>
        <p className="u-muted">{error}</p>
      </GlassCard>
    );
  }

  const items = data?.items || [];
  const unread = data?.meta?.unread ?? 0;

  return (
    <>
      <div className="u-page-head">
        <h1>Notifications</h1>
        <p>
          {unread} non lue(s) sur {data?.meta?.total ?? items.length}
        </p>
      </div>

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button
          type="button"
          className="u-btn sm"
          onClick={() => run(scan)}
          disabled={!items.length}
        >
          Scanner mes localités
        </button>
        <button
          type="button"
          className="u-btn outline sm"
          onClick={() => run(markAllRead)}
          disabled={!unread}
        >
          Tout marquer comme lu
        </button>
      </div>

      {items.length === 0 ? (
        <GlassCard variant="strong" style={{ padding: 26 }}>
          <strong className="u-card-title">Aucune notification</strong>
          <p className="u-muted">
            Abonnez-vous aux alertes depuis la page « Mes favoris », puis lancez un scan.
          </p>
        </GlassCard>
      ) : (
        <div className="u-col" style={{ gap: 12 }}>
          {items.map((n) => {
            const sev = SEVERITY[n.severity] || SEVERITY.info;
            return (
              <article key={n.id} className={sev.cls}>
                <div className="u-notif-head">
                  <b>{n.title}</b>
                  <span>
                    {sev.label} · {n.locality_name} ({n.commune_name}) ·{' '}
                    {String(n.alert_date || n.created_at || '').slice(0, 10)}
                  </span>
                </div>
                <p>{n.message}</p>
                {!n.is_read && (
                  <button
                    type="button"
                    className="u-btn outline sm"
                    onClick={() => run(() => markRead(n.id))}
                  >
                    Marquer comme lu
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}

      <div className="u-note">Alertes calculées à partir des données Open-Meteo.</div>
    </>
  );
}
