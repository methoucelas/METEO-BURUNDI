import { useCallback, useEffect, useState } from 'react';
import useFetch from '../../hooks/useFetch';
import { localitiesService } from '../../services/locationService';
import * as notificationService from '../../services/notificationService';

export default function Notifications() {
  const { data: localities } = useFetch(localitiesService.list);
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({});
  const [subs, setSubs] = useState([]);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [newSub, setNewSub] = useState('');
  const [scanInfo, setScanInfo] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async (unread) => {
    setLoading(true);
    setError('');
    try {
      const [res, s] = await Promise.all([
        notificationService.list({ unread }),
        notificationService.subscriptions(),
      ]);
      setItems(res.items);
      setMeta(res.meta);
      setSubs(s.items);
    } catch (e) {
      setError(e.response?.data?.message || e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh(unreadOnly);
  }, [unreadOnly, refresh]);

  const run = async (action, after) => {
    setError('');
    try {
      await action();
      if (after) after();
      await refresh(unreadOnly);
    } catch (e) {
      setError(e.response?.data?.message || e.message);
    }
  };

  const scanNow = async () => {
    setError('');
    try {
      const res = await notificationService.scan();
      setScanInfo(res);
      await refresh(unreadOnly);
    } catch (e) {
      setError(e.response?.data?.message || e.message);
    }
  };

  return (
    <>
      <div className="page-head">
        <h1>Notifications</h1>
        <div className="actions">
          <label className="muted" style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <input
              type="checkbox"
              checked={unreadOnly}
              onChange={(e) => setUnreadOnly(e.target.checked)}
            />
            Non lues seulement
          </label>
          <button className="btn" onClick={scanNow}>
             Scanner mes abonnements
          </button>
        </div>
      </div>

      <p>
        Les alertes détectées sur vos localités abonnées. Ajouter un favori crée aussi un
        abonnement automatique.
      </p>

      {error && <p className="error">{error}</p>}

      {scanInfo && (
        <div className="card">
          <h3>Scan terminé</h3>
          <p>
            {scanInfo.scanned} localité(s) scannée(s) ·{' '}
            <strong>{scanInfo.created}</strong> nouvelle(s) notification(s)
          </p>
          <small className="muted">
            Les doublons (même alerte, même jour) ne sont pas recréés.
          </small>
        </div>
      )}

      <div className="grid">
        <div className="card stat">
          <span> Total</span>
          <strong>{meta.total ?? 0}</strong>
        </div>
        <div className="card stat">
          <span> unread</span>
          <strong>{meta.unread ?? 0}</strong>
        </div>
        <div className="card stat">
          <span> Abonnements</span>
          <strong>{subs.length}</strong>
        </div>
      </div>

      <div className="card form">
        <label>
          S'abonner à une localité
          <select value={newSub} onChange={(e) => setNewSub(e.target.value)}>
            <option value="">-- Choisir --</option>
            {(localities || [])
              .filter((l) => !subs.some((s) => Number(s.locality_id) === Number(l.id)))
              .map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
          </select>
        </label>
        <div className="actions" style={{ alignSelf: 'end' }}>
          <button
            className="btn"
            disabled={!newSub}
            onClick={() =>
              run(
                () => notificationService.subscribe(Number(newSub)),
                () => setNewSub('')
              )
            }
          >
            S'abonner
          </button>
          {items.length > 0 && (
            <button className="btn ghost" onClick={() => run(() => notificationService.markAllRead())}>
              Tout marquer lu
            </button>
          )}
        </div>
      </div>

      {subs.length > 0 && (
        <div className="card">
          <h3> Mes abonnements</h3>
          {subs.map((s) => (
            <div key={s.subscription_id} className="notif read">
              <div>
                <h4>{s.name}</h4>
                <p className="muted">
                  {s.commune_name}, {s.province_name}
                </p>
              </div>
              <div className="side">
                <button
                  className="btn danger"
                  onClick={() => run(() => notificationService.unsubscribe(s.locality_id))}
                >
                  Se désabonner
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <h3 style={{ margin: '16px 0 8px' }}> Notifications</h3>
      {loading ? (
        <p>Chargement...</p>
      ) : items.length === 0 ? (
        <div className="card">
          <p>
            Aucune notification {unreadOnly ? 'non lue' : ''}. Lancez un scan après vous être abonné
            à des localités.
          </p>
        </div>
      ) : (
        items.map((n) => (
          <div key={n.id} className={`notif ${n.is_read ? 'read' : 'unread'}`}>
            <div>
              <h4>
                <span className={`badge ${n.severity}`}>{n.severity}</span> {n.title}
              </h4>
              <p>{n.message}</p>
              <small className="muted">
                {n.locality_name} ({n.commune_name}) ·{' '}
                {n.alert_date ? String(n.alert_date).slice(0, 10) : ''} ·{' '}
                {new Date(n.created_at).toLocaleString('fr-FR')}
              </small>
            </div>
            <div className="side">
              {!n.is_read && (
                <button
                  className="btn ghost"
                  onClick={() => run(() => notificationService.markRead(n.id))}
                >
                  Marquer lu
                </button>
              )}
            </div>
          </div>
        ))
      )}
    </>
  );
}
