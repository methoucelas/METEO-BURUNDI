import { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useUserPrefs } from '../../context/UserPrefsContext';
import { searchLocalities } from '../../services/locationService';
import { assetUrl } from '../../services/api';
import SafeImg from '../SafeImg';
import AlertsPanel from './AlertsPanel';
import GeoLocation from './GeoLocation';

function initials(name) {
  return (name || 'A N')
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export default function Navbar({
  locationLabel = 'Mukaza, Burundi',
  user,
  notifCount = 0,
  menuOpen = false,
  onToggleMenu,
}) {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { unit, toggleUnit, t } = useUserPrefs();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const timer = useRef(null);

  // Recherche réelle (debounce 250 ms) sur l'API /locations/search
  useEffect(() => {
    const q = query.trim();
    clearTimeout(timer.current);
    if (!q) {
      setResults([]);
      return undefined;
    }
    timer.current = setTimeout(() => {
      searchLocalities(q, 6)
        .then(setResults)
        .catch(() => setResults([]));
    }, 250);
    return () => clearTimeout(timer.current);
  }, [query]);

  const pick = (loc) => {
    setQuery('');
    navigate(`/user/localites?nom=${encodeURIComponent(loc.name)}`);
  };

  const onKey = (e) => {
    if (e.key === 'Enter' && results.length) pick(results[0]);
    if (e.key === 'Escape') setQuery('');
  };

  const onLogout = () => {
    logout();
    navigate('/admin/login', { replace: true });
  };

  return (
    <header className="u-nav">
      <div className="u-nav-top">

         

        {/* Bouton menu (4 carrés) → ouvre le menu latéral caché */}
        <button
          type="button"
          className="u-nav-btn"
          aria-label={t('nav.menu')}
          aria-expanded={menuOpen}
          aria-controls="u-sidebar"
          onClick={onToggleMenu}
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
            <rect width="8" height="8" rx="2" />
            <rect x="10" width="8" height="8" rx="2" />
            <rect y="10" width="8" height="8" rx="2" />
            <rect x="10" y="10" width="8" height="8" rx="2" />
          </svg>
        </button>

       {/* Localisation réelle (géolocalisation du navigateur) */}
        <GeoLocation fallback={locationLabel} />

        {/* Recherche */}
        <div className="u-search">
          <input
            aria-label={t('nav.search')}
            placeholder={t('nav.search')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKey}
            onBlur={() => setTimeout(() => setQuery(''), 180)}
          />
          {query.trim() && (
            <div className="u-search-pop">
              <div className="pop-label">{t('nav.places')}</div>
              {results.map((n) => (
                <button key={n.id} type="button" onMouseDown={() => pick(n)}>
                  {n.name}
                  <small>
                    {n.commune_name} · {n.province_name}
                  </small>
                </button>
              ))}
              {!results.length && (
                <div className="empty">{t('nav.searchEmpty', { q: query.trim() })}</div>
              )}
            </div>
          )}
        </div>

        
        
        {/* Unité °C / °F (bascule les températures affichées) */}
        <button
          type="button"
          className="u-unit"
          aria-label={t('nav.unit')}
          aria-pressed={unit === '°F'}
          title={t('nav.unit')}
          onClick={toggleUnit}
        >
          {unit}
        </button>

        {/* Alertes météo : anomalies de la localité courante + favoris */}
        <AlertsPanel />

        {/* Cloche + pastille (notifications réelles de l'utilisateur) */}
        <NavLink
          to="/user/notifications"
          className="u-nav-btn"
          aria-label={t('nav.notif', { n: notifCount })}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 3a6 6 0 0 0-6 6v5l-2 3h16l-2-3V9a6 6 0 0 0-6-6zm-2 16a2 2 0 0 0 4 0z" />
          </svg>
          {notifCount > 0 && <span className="u-badge-dot" />}
        </NavLink>

        {/* Avatar : photo de profil si définie, sinon initiales */}
        <NavLink to="/user/profil" className="u-avatar" aria-label={t('nav.profile')}>
          {user?.photo ? (
            <SafeImg src={assetUrl(user.photo)} alt={user.full_name || t('nav.profile')} />
          ) : (
            initials(user?.full_name)
          )}
        </NavLink>

        
      
      </div>
    </header>
  );
}
