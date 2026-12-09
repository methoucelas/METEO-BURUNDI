import { Suspense, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Building2,
  CalendarDays,
  CircleHelp,
  CloudSun,
  History,
  LayoutDashboard,
  LogOut,
  Map,
  MapPin,
  MessageSquare,
  Search,
  Settings,
  Sparkles,
  TriangleAlert,
  User,
  Users,
} from 'lucide-react';
import logo from '../assets/images/logo-meteo.png';
import PageLoader from '../components/PageLoader';
import SafeImg from '../components/SafeImg';
import { useAuth } from '../context/AuthContext';
import { assetUrl } from '../services/api';
import * as notificationService from '../services/notificationService';
import { localitiesService } from '../services/locationService';

const groups = [
  [
    'Général',
    [
      ['/admin', 'Tableau de bord', LayoutDashboard],
      ['/admin/users', 'Utilisateurs', Users],
      ['/admin/history', 'Historique', History],
      ['/admin/profile', 'Mon profil', User],
    ],
  ],
  [
    'Géographie',
    [
      ['/admin/provinces', 'Provinces', Map],
      ['/admin/communes', 'Communes', Building2],
      ['/admin/localities', 'Localités', MapPin],
    ],
  ],
  [
    'Météo',
    [
      ['/admin/weather', 'Surveillance météo', CloudSun],
      ['/admin/forecasts', 'Prévisions', CalendarDays],
      ['/admin/ai', 'Analyse IA', Sparkles],
      ['/admin/alerts', 'Alertes', TriangleAlert],
      ['/admin/notifications', 'Notifications', Bell],
      ['/admin/chat', 'Assistant IA', MessageSquare],
    ],
  ],
];

const flatLinks = groups.flatMap(([, links]) => links);

function initials(name) {
  return (name || 'A')
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

/** Avatar : photo de profil si definie, sinon initiales. */
function Avatar({ user }) {
  const src = assetUrl(user?.photo);
  if (src) return <SafeImg className="avatar" src={src} alt={user?.full_name || ''} />;
  return <span className="avatar">{initials(user?.full_name)}</span>;
}

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [notifCount, setNotifCount] = useState(0);
  const [localities, setLocalities] = useState([]);

  // Nombre total de notifications existantes (badge de la cloche)
  useEffect(() => {
    let alive = true;
    notificationService
      .list({ limit: 1 })
      .then((res) => alive && setNotifCount(res.meta?.total ?? 0))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [pathname]); // re-fetch à chaque changement de page

  // Localités disponibles pour la recherche globale
  useEffect(() => {
    localitiesService
      .list()
      .then(setLocalities)
      .catch(() => {});
  }, []);

  const q = query.trim().toLowerCase();
  const locResults = q
    ? localities.filter((l) => l.name.toLowerCase().includes(q)).slice(0, 6)
    : [];
  const pageResults = q
    ? flatLinks.filter(([, label]) => label.toLowerCase().includes(q))
    : [];

  const go = (path) => {
    setQuery('');
    navigate(path);
  };

  // Choisir une localité → situation climatique actuelle
  const goLocality = (l) => go(`/admin/weather?locality=${l.id}`);

  const onSearchKey = (e) => {
    if (e.key === 'Enter') {
      if (locResults.length) goLocality(locResults[0]);
      else if (pageResults.length) go(pageResults[0][0]);
    }
    if (e.key === 'Escape') setQuery('');
  };

  return (
    <div className="app-shell">
      <div className="app-frame">
        {/* ---------------- Sidebar foncée ---------------- */}
        <aside className={open ? 'sidebar open' : 'sidebar'}>
          <div className="sidebar-brand">
            <SafeImg className="brand-img" src={logo} alt="" />
            <div>
              <strong>Météo Burundi</strong>
              <small>Admin Panel</small>
            </div>
          </div>

          <nav>
            {groups.map(([label, links]) => (
              <div key={label}>
                <span className="nav-label">{label}</span>
                {links.map(([to, text, Icon]) => (
                  <NavLink key={to} to={to} end={to === '/admin'} onClick={() => setOpen(false)}>
                    <Icon size={17} strokeWidth={2} />
                    {text}
                  </NavLink>
                ))}
              </div>
            ))}
          </nav>

          <div className="sidebar-foot">
            <NavLink to="/admin/settings" onClick={() => setOpen(false)}>
              <Settings size={17} strokeWidth={2} />
              Paramètres
            </NavLink>
            <NavLink to="/admin/chat" onClick={() => setOpen(false)}>
              <CircleHelp size={17} strokeWidth={2} />
              Aide &amp; Assistant
            </NavLink>
            <div className="user-chip">
              <Avatar user={user} />
              <div>
                <strong>{user?.full_name || user?.email}</strong>
                <small>{user?.role}</small>
              </div>
            </div>
            <button className="btn side-logout" onClick={logout}>
              <LogOut size={16} strokeWidth={2} />
              Déconnexion
            </button>
          </div>
        </aside>

        {/* ---------------- Colonne principale ---------------- */}
        <div className="app-main">
          <header className="topbar">
            <button className="menu" onClick={() => setOpen(!open)} aria-label="Menu">
              ☰
            </button>

            <div className="topbar-user">
              <Avatar user={user} />
              <strong>{user?.full_name}</strong>
            </div>

            <div className="search-wrap">
              <Search size={16} />
              <input
                placeholder="Rechercher une localité, une page..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={onSearchKey}
                onBlur={() => setTimeout(() => setQuery(''), 180)}
                aria-label="Rechercher une localité ou une page"
              />
              {q && (
                <div className="search-pop">
                  {locResults.length > 0 && (
                    <>
                      <div className="pop-label">Localités</div>
                      {locResults.map((l) => (
                        <button
                          key={l.id}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            goLocality(l);
                          }}
                        >
                          <MapPin size={15} />
                          {l.name}
                        </button>
                      ))}
                    </>
                  )}
                  {pageResults.length > 0 && (
                    <>
                      <div className="pop-label">Pages</div>
                      {pageResults.map(([path, label, Icon]) => (
                        <button
                          key={path}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            go(path);
                          }}
                        >
                          <Icon size={15} />
                          {label}
                        </button>
                      ))}
                    </>
                  )}
                  {!locResults.length && !pageResults.length && (
                    <div className="empty">Aucun résultat pour « {query.trim()} »</div>
                  )}
                </div>
              )}
            </div>

            <div className="topbar-actions">
              <button
                className="icon-btn"
                title={`${notifCount} notification(s)`}
                onClick={() => navigate('/admin/notifications')}
              >
                <Bell size={18} />
                {notifCount > 0 && <i className="dot">{notifCount > 9 ? '9+' : notifCount}</i>}
              </button>
              <button
                className="icon-btn"
                title="Paramètres"
                onClick={() => navigate('/admin/settings')}
              >
                <Settings size={18} />
              </button>
            </div>
          </header>

          <main className="content">
            <Suspense fallback={<PageLoader />}>
              <Outlet />
            </Suspense>
          </main>

          <footer className="app-footer">
            © 2026 Météo Burundi · Données météo Open-Meteo · Espace administrateur
          </footer>
        </div>
      </div>
    </div>
  );
}
