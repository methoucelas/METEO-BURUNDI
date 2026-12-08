import { useEffect, useState } from 'react';

/**
 * Localisation réelle de l'utilisateur (API de géolocalisation du navigateur).
 * Affiche « Tu es maintenant ici » + la ville trouvée (reverse geocoding gratuit).
 * Repli : libellé passé en prop si la permission est refusée ou absente.
 */
export default function GeoLocation({ fallback = 'Mukaza, Burundi' }) {
  const [state, setState] = useState({ status: 'loading', place: null });

  useEffect(() => {
    if (!navigator.geolocation) {
      setState({ status: 'off', place: null });
      return undefined;
    }

    let alive = true;

    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        let place = null;
        try {
          const res = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${coords.latitude}&longitude=${coords.longitude}&localityLanguage=fr`
          );
          const data = await res.json();
          // Niveau localité/commune uniquement — jamais principalSubdivision (province)
          const raw = data?.locality || data?.city || data?.suburb || data?.neighbourhood;
          place = raw ? raw.replace(/^(commune de|ville de|cité de)\s+/i, '') : null;
        } catch {
          // Hors ligne : on affiche juste le message de position.
        }
        if (alive) setState({ status: 'ok', place });
      },
      () => {
        if (alive) setState({ status: 'denied', place: null });
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 }
    );

    return () => {
      alive = false;
    };
  }, []);

  const label =
    state.status === 'loading'
      ? 'Localisation en cours…'
      : state.status === 'ok'
        ? 'vous etes'
        : state.status === 'denied'
          ? 'Localisation désactivée'
          : fallback;

  const title =
    state.status === 'ok'
      ? 'Position détectée par votre navigateur'
      : 'Autorisez la localisation pour voir votre position réelle';

  return (
    <div className="u-nav-loc" title={title} aria-live="polite">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 2a8 8 0 0 0-8 8c0 6 8 12 8 12s8-6 8-12a8 8 0 0 0-8-8zm0 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6z" />
      </svg>
      <span>
        {label}
        {state.status === 'ok' && state.place ? ` · ${state.place}` : ''}
      </span>
    </div>
  );
}
