/**
 * Dictionnaire de l'espace utilisateur (français / anglais).
 * Clés en pointé : 'nav.search', 'settings.theme'…
 * Interpolation : t('nav.searchEmpty', { q }) → remplace {q}.
 * Une clé absente du dictionnaire est retournée telle quelle.
 */
export const STRINGS = {
  fr: {
    /* ---------- En-tête ---------- */
    'nav.menu': 'Afficher le menu',
    'nav.search': 'Rechercher une localité…',
    'nav.places': 'Localités',
    'nav.searchEmpty': 'Recherche en cours… ou aucun résultat pour « {q} »',
    'nav.notif': 'Notifications : {n} non lue(s)',
    'nav.profile': 'Mon profil',
    'nav.unit': 'Unité de température',

    /* ---------- Géolocalisation ---------- */
    'geo.loading': 'Localisation en cours…',
    'geo.here': 'vous etes',
    'geo.off': 'Localisation désactivée',
    'geo.titleOk': 'Position détectée par votre navigateur',
    'geo.titleDenied': 'Autorisez la localisation pour voir votre position réelle',

    /* ---------- Alertes météo (navbar) ---------- */
    'alerts.region': 'Alertes météo',
    'alerts.badge': 'Alertes météo : {n} en cours',
    'alerts.title': 'Anomalies climatiques',
    'alerts.checking': 'Vérification des conditions…',
    'alerts.none': 'Aucune localité à surveiller.',
    'alerts.error': 'Alertes indisponibles.',
    'alerts.ok': 'Aucune anomalie détectée.',
    'alerts.mine': 'Ma localité',
    'alerts.fav': 'Favori',
    'alerts.sev.danger': 'Critique',
    'alerts.sev.warning': 'Attention',
    'alerts.sev.info': 'Info',
    'alerts.now': 'en cours',
    'alerts.forecast': 'prévision',

    /* ---------- Menu latéral ---------- */
    'side.brandSub': 'Espace utilisateur',
    'side.close': 'Fermer le menu',
    'side.main': 'Menu principal',
    'side.localities': 'Localités',
    'side.province': 'Province',
    'side.commune': 'Commune',
    'side.locality': 'Localité',
    'side.showDash': 'Afficher le dashboard',
    'side.notConnected': 'Non connecté',
    'side.logout': 'Se déconnecter',
    'menu.home': 'Accueil',
    'menu.dashboard': 'Tableau de bord',
    'menu.forecast': 'Prévisions 7 jours',
    'menu.map': 'Carte interactive',
    'menu.analysis': 'Analyse IA',
    'menu.favorites': 'Mes favoris',
    'menu.assistant': 'Assistant AI',
    'menu.settings': 'Paramètres',

    /* ---------- Navigation basse ---------- */
    'bottom.map': 'Carte',
    'bottom.fav': 'Favoris',
    'bottom.assistant': 'Assistant',
    'bottom.profile': 'Profil',

    /* ---------- Pied de page ---------- */
    'footer': '© 2026 Météo Burundi · Données météo Open-Meteo · Espace utilisateur',

    /* ---------- Paramètres ---------- */
    'settings.title': 'Paramètres',
    'settings.appearance': 'Apparence et langue',
    'settings.appearanceNote': 'Réglages appliqués immédiatement à tout l’espace utilisateur.',
    'settings.theme': 'Thème',
    'settings.dark': 'Sombre',
    'settings.light': 'Clair',
    'settings.language': 'Langue',
    'settings.notif': 'Notifications et unités',
    'settings.rainWeb': 'Alertes de pluie (web)',
    'settings.rainEmail': 'Alertes par e-mail',
    'settings.quietFrom': 'Silence à partir de',
    'settings.quietTo': 'Jusqu’à',
    'settings.unit': 'Unité',
    'settings.security': 'Sécurité',
    'settings.changePwd': 'Changer le mot de passe',
    'settings.delAccount': 'Supprimer le compte',
    'settings.delConfirm': 'Supprimer définitivement votre compte ? Cette action est irréversible.',
    'settings.currentPwd': 'Mot de passe actuel',
    'settings.newPwd': 'Nouveau mot de passe',
    'settings.confirmPwd': 'Confirmer le nouveau mot de passe',
    'settings.save': 'Enregistrer',
    'settings.cancel': 'Annuler',
    'settings.pwdMismatch': 'Les deux mots de passe ne correspondent pas.',
    'settings.pwdChanged': 'Mot de passe modifié avec succès.',
    'settings.note': 'Les alertes sont envoyées pour la localité sélectionnée dans le menu latéral.',

    /* ---------- Carte météo ---------- */
    'map.title': 'Carte météorologique',
    'map.subtitle': 'Valeurs actuelles pour les principales localités du Burundi.',
    'map.loading': 'Chargement de la carte (météo réelle)…',
    'map.unavailable': 'Carte indisponible',
    'map.note': 'Carte réelle · tuiles OpenStreetMap · radar de pluie RainViewer.',
    'map.rain': 'Pluie',
    'map.temp': 'Température',
    'map.humidity': 'Humidité',
    'map.wind': 'Vent',
    'map.radar': 'Radar pluie',
    'map.zoomIn': 'Zoom avant',
    'map.zoomOut': 'Zoom arrière',
    'map.recenter': 'Recentrer sur le Burundi',
    'map.dragHint': 'Glissez la carte pour vous déplacer · boutons pour zoomer',
    'map.legendSun': 'Ensoleillé',
    'map.legendRain': 'Pluie (radar)',
    'map.week7': 'Voir les 7 jours',
    'map.detail': 'Détail de la localité',

    /* ---------- Divers ---------- */
    'common.loading': 'Chargement…',
  },

  en: {
    /* ---------- Header ---------- */
    'nav.menu': 'Open menu',
    'nav.search': 'Search a locality…',
    'nav.places': 'Localities',
    'nav.searchEmpty': 'Searching… or no result for “{q}”',
    'nav.notif': 'Notifications: {n} unread',
    'nav.profile': 'My profile',
    'nav.unit': 'Temperature unit',

    /* ---------- Geolocation ---------- */
    'geo.loading': 'Locating…',
    'geo.here': 'you are',
    'geo.off': 'Location disabled',
    'geo.titleOk': 'Position detected by your browser',
    'geo.titleDenied': 'Allow location to see your real position',

    /* ---------- Weather alerts (navbar) ---------- */
    'alerts.region': 'Weather alerts',
    'alerts.badge': 'Weather alerts: {n} active',
    'alerts.title': 'Climate anomalies',
    'alerts.checking': 'Checking conditions…',
    'alerts.none': 'No locality to monitor.',
    'alerts.error': 'Alerts unavailable.',
    'alerts.ok': 'No anomaly detected.',
    'alerts.mine': 'My locality',
    'alerts.fav': 'Favorite',
    'alerts.sev.danger': 'Critical',
    'alerts.sev.warning': 'Warning',
    'alerts.sev.info': 'Info',
    'alerts.now': 'ongoing',
    'alerts.forecast': 'forecast',

    /* ---------- Sidebar ---------- */
    'side.brandSub': 'User space',
    'side.close': 'Close menu',
    'side.main': 'Main menu',
    'side.localities': 'Localities',
    'side.province': 'Province',
    'side.commune': 'Commune',
    'side.locality': 'Locality',
    'side.showDash': 'Show dashboard',
    'side.notConnected': 'Not signed in',
    'side.logout': 'Sign out',
    'menu.home': 'Home',
    'menu.dashboard': 'Dashboard',
    'menu.forecast': '7-day forecast',
    'menu.map': 'Interactive map',
    'menu.analysis': 'AI analysis',
    'menu.favorites': 'My favorites',
    'menu.assistant': 'AI assistant',
    'menu.settings': 'Settings',

    /* ---------- Bottom nav ---------- */
    'bottom.map': 'Map',
    'bottom.fav': 'Favorites',
    'bottom.assistant': 'Assistant',
    'bottom.profile': 'Profile',

    /* ---------- Footer ---------- */
    'footer': '© 2026 Météo Burundi · Weather data from Open-Meteo · User space',

    /* ---------- Settings ---------- */
    'settings.title': 'Settings',
    'settings.appearance': 'Appearance & language',
    'settings.appearanceNote': 'Settings applied immediately across the user space.',
    'settings.theme': 'Theme',
    'settings.dark': 'Dark',
    'settings.light': 'Light',
    'settings.language': 'Language',
    'settings.notif': 'Notifications & units',
    'settings.rainWeb': 'Rain alerts (web)',
    'settings.rainEmail': 'Email alerts',
    'settings.quietFrom': 'Quiet from',
    'settings.quietTo': 'Until',
    'settings.unit': 'Unit',
    'settings.security': 'Security',
    'settings.changePwd': 'Change password',
    'settings.delAccount': 'Delete account',
    'settings.delConfirm': 'Permanently delete your account? This action cannot be undone.',
    'settings.currentPwd': 'Current password',
    'settings.newPwd': 'New password',
    'settings.confirmPwd': 'Confirm new password',
    'settings.save': 'Save',
    'settings.cancel': 'Cancel',
    'settings.pwdMismatch': 'The two passwords do not match.',
    'settings.pwdChanged': 'Password updated successfully.',
    'settings.note': 'Alerts are sent for the locality selected in the side menu.',

    /* ---------- Weather map ---------- */
    'map.title': 'Weather map',
    'map.subtitle': 'Current values for the main localities of Burundi.',
    'map.loading': 'Loading the map (live weather)…',
    'map.unavailable': 'Map unavailable',
    'map.note': 'Real map · OpenStreetMap tiles · RainViewer rain radar.',
    'map.rain': 'Rain',
    'map.temp': 'Temperature',
    'map.humidity': 'Humidity',
    'map.wind': 'Wind',
    'map.radar': 'Rain radar',
    'map.zoomIn': 'Zoom in',
    'map.zoomOut': 'Zoom out',
    'map.recenter': 'Recenter on Burundi',
    'map.dragHint': 'Drag the map to pan · buttons to zoom',
    'map.legendSun': 'Sunny',
    'map.legendRain': 'Rain (radar)',
    'map.week7': 'See the 7 days',
    'map.detail': 'Locality detail',

    /* ---------- Misc ---------- */
    'common.loading': 'Loading…',
  },
};

/** Traduit une clé ; `vars` remplace les jetons {nom}. */
export function translate(lang, key, vars) {
  const dict = STRINGS[lang] || STRINGS.fr;
  let s = dict[key];
  if (s == null) s = STRINGS.fr[key];
  if (s == null) return key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  }
  return s;
}
