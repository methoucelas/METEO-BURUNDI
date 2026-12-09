import { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Bot,
  BrainCircuit,
  CalendarDays,
  ChevronDown,
  House,
  LayoutDashboard,
  LogOut,
  Map,
  MapPin,
  Settings,
  Star,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useUserPrefs } from '../../context/UserPrefsContext';

/** Modules de l'espace utilisateur simple : chaque menu avec son icône.
 *  « Localités » est géré à part (sélecteur province → commune → localité).
 *  `label` = français de référence, `labelKey` = clé i18n (fr/en). */
export const MENU_ITEMS = [
  { to: '/user', label: 'Accueil', labelKey: 'menu.home', end: true, Icon: House },
  { to: '/user/tableau-de-bord', label: 'Tableau de bord', labelKey: 'menu.dashboard', Icon: LayoutDashboard },
  { to: '/user/previsions', label: 'Prévisions 7 jours', labelKey: 'menu.forecast', Icon: CalendarDays },
  { to: '/user/carte', label: 'Carte interactive', labelKey: 'menu.map', Icon: Map },
  { to: '/user/analyse-ia', label: 'Analyse IA', labelKey: 'menu.analysis', Icon: BrainCircuit },
  { to: '/user/favoris', label: 'Mes favoris', labelKey: 'menu.favorites', Icon: Star },
  { to: '/user/assistant', label: 'Assistant AI', labelKey: 'menu.assistant', Icon: Bot },
  { to: '/user/parametres', label: 'Paramètres', labelKey: 'menu.settings', Icon: Settings },
];

const NavItem = ({ item, open, onClose }) => {
  const { to, label, labelKey, end, Icon } = item;
  const { t } = useUserPrefs();
  return (
    <NavLink
      to={to}
      end={end}
      tabIndex={open ? 0 : -1}
      onClick={onClose}
      className={({ isActive }) => (isActive ? 'u-side-link active' : 'u-side-link')}
    >
      <Icon size={20} aria-hidden="true" />
      <span>{t(labelKey)}</span>
    </NavLink>
  );
};

/**
 * Menu latéral caché (desktop + mobile) : apparaît depuis la gauche
 * au clic sur le bouton 4 carrés de l'en-tête.
 * Fermeture : bouton X, clic sur le voile, Échap ou choix d'un module.
 * En bas : déconnexion → page de connexion.
 */
export default function Sidebar({ open, onClose, user }) {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { locality, setLocality, provinces, communesOf, localitiesOf, loading, t } = useUserPrefs();

  // Sélecteur intégré : province → commune → localité (données réelles)
  const [pickerOpen, setPickerOpen] = useState(false);
  const [[province, commune, localiteId], setChain] = useState(() => [
    locality?.province || '',
    locality?.commune || '',
    locality?.id || null,
  ]);

  // Resynchronise la chaîne quand la localité sélectionnée change ailleurs
  useEffect(() => {
    if (!locality) return;
    setChain([locality.province, locality.commune, locality.id]);
  }, [locality]);

  const communes = communesOf(province);
  const localites = localitiesOf(province, commune);

  const onProvince = (e) => {
    const p = e.target.value;
    const c = communesOf(p)[0] || '';
    const l = localitiesOf(p, c)[0];
    setChain([p, c, l?.id ?? null]);
  };

  const onCommune = (e) => {
    const c = e.target.value;
    const l = localitiesOf(province, c)[0];
    setChain([province, c, l?.id ?? null]);
  };

  /** Choix validé : mémorise la localité puis affiche SON dashboard. */
  const showDashboard = (id) => {
    const picked = id || localiteId;
    if (picked) setLocality(picked);
    onClose();
    navigate('/user/tableau-de-bord');
  };

  const onLogout = () => {
    logout();
    onClose();
    navigate('/admin/login', { replace: true });
  };

  // Fermeture au clavier (Échap)
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <>
      {/* Voile derrière le menu */}
      <div
        className={open ? 'u-side-overlay show' : 'u-side-overlay'}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        id="u-sidebar"
        className={open ? 'u-sidebar open' : 'u-sidebar'}
        aria-label={t('side.main')}
        aria-hidden={!open}
      >
        <div className="u-side-head">
          <span className="u-side-brand">
            Météo Burundi
            <small>{t('side.brandSub')}</small>
          </span>
          <button type="button" className="u-nav-btn" aria-label={t('side.close')} onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <nav className="u-side-nav">
          {MENU_ITEMS.slice(0, 2).map((item) => (
            <NavItem key={item.to} item={item} open={open} onClose={onClose} />
          ))}

          {/* ---- Localités : sélecteur intégré (sans changer de page) ---- */}
          <button
            type="button"
            className="u-side-link u-side-pick"
            aria-expanded={pickerOpen}
            aria-controls="u-side-selects"
            tabIndex={open ? 0 : -1}
            onClick={() => setPickerOpen((o) => !o)}
          >
            <MapPin size={20} aria-hidden="true" />
            <span>{t('side.localities')}</span>
            <ChevronDown className="u-side-chev" size={18} aria-hidden="true" />
          </button>

          {pickerOpen && (
            <div className="u-side-selects" id="u-side-selects">
              <label className="u-sr-only" htmlFor="side-province">
                {t('side.province')}
              </label>
              <select
                id="side-province"
                value={province}
                onChange={onProvince}
                disabled={loading}
                tabIndex={open ? 0 : -1}
              >
                {provinces.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>

              <label className="u-sr-only" htmlFor="side-commune">
                {t('side.commune')}
              </label>
              <select
                id="side-commune"
                value={commune}
                onChange={onCommune}
                disabled={loading}
                tabIndex={open ? 0 : -1}
              >
                {communes.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>

              <label className="u-sr-only" htmlFor="side-localite">
                {t('side.locality')}
              </label>
              <select
                id="side-localite"
                value={localiteId ?? ''}
                onChange={(e) => showDashboard(Number(e.target.value))}
                disabled={loading}
                tabIndex={open ? 0 : -1}
              >
                {localites.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                className="u-btn sm block"
                tabIndex={open ? 0 : -1}
                onClick={() => showDashboard()}
              >
                {t('side.showDash')}
              </button>
            </div>
          )}

          {MENU_ITEMS.slice(2).map((item) => (
            <NavItem key={item.to} item={item} open={open} onClose={onClose} />
          ))}
        </nav>

        {/* Pied du sidebar : compte + déconnexion */}
        <div className="u-side-foot">
          {user ? (
            <>
              <b>{user.full_name}</b>
              <span>{user.email}</span>
            </>
          ) : (
            <span>{t('side.notConnected')}</span>
          )}
          <button type="button" className="u-side-logout" tabIndex={open ? 0 : -1} onClick={onLogout}>
            <LogOut size={18} aria-hidden="true" />
            {t('side.logout')}
          </button>
        </div>
      </aside>
    </>
  );
}
