import { Link, useNavigate } from 'react-router-dom';
import FavoriteCard from '../../components/user/FavoriteCard';
import GlassCard from '../../components/user/GlassCard';
import { isAuthed } from '../../context/UserPrefsContext';
import useResource from '../../hooks/useResource';
import * as favoritesService from '../../services/favoritesService';
import {
  subscribe,
  subscriptions,
  unsubscribe,
} from '../../services/notificationService';
import { getCurrentByCoords } from '../../services/weatherService';
import { kindOfCode } from '../../utils/weather';

export default function Favorites() {
  const navigate = useNavigate();
  const authed = isAuthed();

  // Favoris + météo actuelle + abonnements alertes (tout en parallèle)
  const { data, loading, error, reload } = useResource(async () => {
    if (!authed) return { items: [], subs: [], authed: false };

    const [list, subs] = await Promise.all([
      favoritesService.list(),
      subscriptions().catch(() => ({ items: [] })),
    ]);

    const items = await Promise.all(
      (list || []).map(async (f) => {
        try {
          const c = await getCurrentByCoords(f.latitude, f.longitude);
          return {
            ...f,
            kind: kindOfCode(c.weather_code, c.is_day),
            temp: Math.round(c.temperature),
          };
        } catch {
          return { ...f, kind: 'eclaircies', temp: null };
        }
      })
    );

    const subIds = (subs.items || []).map((s) => s.locality_id ?? s.id);
    return { items, subs: subIds, authed: true };
  }, [authed]);

  const items = data?.items || [];
  const subs = data?.subs || [];

  const toggleAlerts = async (f) => {
    try {
      if (subs.includes(f.locality_id)) await unsubscribe(f.locality_id);
      else await subscribe(f.locality_id);
      reload();
    } catch (e) {
      if (e.response?.status === 401) navigate('/admin/login');
    }
  };

  const removeFav = async (f) => {
    try {
      await favoritesService.remove(f.locality_id);
      reload();
    } catch (e) {
      if (e.response?.status === 401) navigate('/admin/login');
    }
  };

  if (!authed) {
    return (
      <>
        <div className="u-page-head">
          <h1>Mes localités favorites</h1>
        </div>
        <GlassCard variant="strong" style={{ padding: 26 }}>
          <strong className="u-card-title">Connectez-vous pour gérer vos favoris</strong>
          <p className="u-muted">
            Vos localités favorites et leurs alertes sont enregistrées dans votre compte.
          </p>
          <Link to="/admin/login" className="u-btn" style={{ marginTop: 8 }}>
            Se connecter ou s’inscrire
          </Link>
        </GlassCard>
      </>
    );
  }

  if (loading && !data) {
    return (
      <GlassCard>
        <p className="u-muted">Chargement de vos favoris…</p>
      </GlassCard>
    );
  }

  if (error && !data) {
    return (
      <GlassCard>
        <strong className="u-card-title">Favoris indisponibles</strong>
        <p className="u-muted">{error}</p>
      </GlassCard>
    );
  }

  return (
    <>
      <div className="u-page-head">
        <h1>Mes localités favorites</h1>
        <Link to="/user/localites" className="u-btn">
          Ajouter une localité
        </Link>
      </div>

      {items.length === 0 ? (
        <GlassCard variant="strong" style={{ padding: 26 }}>
          <strong className="u-card-title">Aucune localité favorite</strong>
          <p className="u-muted">
            Ouvrez la page « Localités », choisissez une commune puis ajoutez-la à vos favoris.
          </p>
          <Link to="/user/localites" className="u-btn" style={{ marginTop: 8 }}>
            Parcourir les localités
          </Link>
        </GlassCard>
      ) : (
        <div className="u-grid-4">
          {items.map((fav) => (
            <FavoriteCard
              key={fav.locality_id}
              fav={{
                name: fav.name,
                province: fav.province_name,
                kind: fav.kind,
                temp: fav.temp,
                alerts: subs.includes(fav.locality_id),
              }}
              onToggleAlerts={() => toggleAlerts(fav)}
              onRemove={() => removeFav(fav)}
            />
          ))}
        </div>
      )}

      <div className="u-note">
        Données Open-Meteo en temps réel · les alertes sont envoyées pour les localités abonnées.
      </div>
    </>
  );
}
