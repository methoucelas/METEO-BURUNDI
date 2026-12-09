import { Suspense, useState } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '../components/user/Navbar';
import BottomNav from '../components/user/BottomNav';
import Sidebar from '../components/user/Sidebar';
import PageLoader from '../components/PageLoader';
import { useAuth } from '../context/AuthContext';
import { isAuthed, useUserPrefs } from '../context/UserPrefsContext';
import useResource from '../hooks/useResource';
import { list as listNotifications } from '../services/notificationService';
import '../styles/user.css';

/**
 * Layout de l'espace utilisateur simple :
 * fond photo + conteneur verre + en-tête (recherche, localisation, avatar)
 * + menu latéral caché (bouton 4 carrés) + zone de contenu + nav basse mobile.
 */
export default function UserLayout() {
  const { user } = useAuth();
  const { localityLabel, loading, theme, lang, t } = useUserPrefs();
  const [menuOpen, setMenuOpen] = useState(false);

  // Notifications non lues (seulement si connecté)
  const { data: unread } = useResource(async () => {
    if (!isAuthed()) return 0;
    try {
      const { meta } = await listNotifications({ limit: 30 });
      return meta?.unread ?? 0;
    } catch {
      return 0;
    }
  }, []);

  return (
    <div className={theme === 'light' ? 'user-app theme-light' : 'user-app'} lang={lang}>
      <div className="u-container">
        <Navbar
          locationLabel={loading ? 'Burundi' : localityLabel}
          user={user}
          notifCount={unread || 0}
          menuOpen={menuOpen}
          onToggleMenu={() => setMenuOpen((o) => !o)}
        />
        <main className="u-main">
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </main>
        <footer className="u-footer">{t('footer')}</footer>
      </div>
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} user={user} />
      <BottomNav />
    </div>
  );
}
