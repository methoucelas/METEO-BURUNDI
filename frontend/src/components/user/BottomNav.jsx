import { NavLink } from 'react-router-dom';
import { useUserPrefs } from '../../context/UserPrefsContext';

/** Navigation basse mobile (5 entrées) — variantes mobiles des maquettes. */
const ITEMS = [
  { to: '/user', labelKey: 'menu.home', end: true, icon: 'M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7h-6v7H4a1 1 0 0 1-1-1z' },
  { to: '/user/carte', labelKey: 'bottom.map', icon: 'M9 3 3 5.5v15L9 18l6 3 6-2.5v-15L15 6zm0 2.2 6 2.6M9 18V5.2' },
  { to: '/user/favoris', labelKey: 'bottom.fav', icon: 'M12 21s-7-4.7-9.3-9A5.4 5.4 0 0 1 12 6.6 5.4 5.4 0 0 1 21.3 12C19 16.3 12 21 12 21z' },
  { to: '/user/assistant', labelKey: 'bottom.assistant', icon: 'M4 5h16v11H8l-4 4z' },
  { to: '/user/profil', labelKey: 'bottom.profile', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 9a7 7 0 0 1 14 0z' },
];

export default function BottomNav() {
  const { t } = useUserPrefs();
  return (
    <nav className="u-bottomnav" aria-label="Navigation mobile">
      {ITEMS.map((it) => (
        <NavLink key={it.to} to={it.to} end={it.end}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={it.icon} />
          </svg>
          <span>{t(it.labelKey)}</span>
        </NavLink>
      ))}
    </nav>
  );
}
