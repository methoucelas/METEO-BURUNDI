import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { localitiesService } from '../services/locationService';

/** Préférences de l'espace utilisateur : unités + localité sélectionnée (API réelle). */
const UserPrefsContext = createContext(null);

const STORAGE_KEY = 'meteo.localityId';
const DEFAULT_ID = 16; // Mukaza (Bujumbura)

/** Ligne brute de l'API → objet localité normalisé. */
function normalize(l) {
  return {
    id: l.id,
    name: l.name,
    commune: l.commune_name || l.commune || '',
    province: l.province_name || l.province || '',
    latitude: Number(l.latitude),
    longitude: Number(l.longitude),
  };
}

export function UserPrefsProvider({ children }) {
  const [unit, setUnit] = useState('°C'); // '°C' | '°F'
  const [localities, setLocalities] = useState([]);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState('');

  // Localité choisie (mémorisée entre les sessions)
  const [localityId, setLocalityId] = useState(() => {
    const saved = Number(localStorage.getItem(STORAGE_KEY));
    return Number.isFinite(saved) && saved > 0 ? saved : DEFAULT_ID;
  });

  // Liste réelle des localités du Burundi (42) : sert de cascade
  // province → commune → localité et d'alimentation de la carte.
  useEffect(() => {
    let alive = true;
    localitiesService
      .list()
      .then((rows) => {
        if (!alive) return;
        setLocalities((rows || []).map(normalize));
        setReady(true);
      })
      .catch((e) => {
        if (!alive) return;
        setLoadError(e.response?.data?.message || e.message || 'Localités indisponibles');
        setReady(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  const setLocality = useCallback((next) => {
    const id = typeof next === 'object' ? next?.id : Number(next);
    if (!id) return;
    setLocalityId(id);
    try {
      localStorage.setItem(STORAGE_KEY, String(id));
    } catch {
      /* stockage indisponible */
    }
  }, []);

  const locality = useMemo(() => {
    if (!localities.length) return null;
    return (
      localities.find((l) => l.id === localityId) ||
      localities.find((l) => l.id === DEFAULT_ID) ||
      localities[0]
    );
  }, [localities, localityId]);

  const value = useMemo(() => {
    // Cascade : { province: { commune: [localité, ...] } }
    const cascade = {};
    for (const l of localities) {
      if (!cascade[l.province]) cascade[l.province] = {};
      if (!cascade[l.province][l.commune]) cascade[l.province][l.commune] = [];
      cascade[l.province][l.commune].push(l);
    }
    const provinces = Object.keys(cascade).sort((a, b) => a.localeCompare(b, 'fr'));
    const communesOf = (p) =>
      Object.keys(cascade[p] || {}).sort((a, b) => a.localeCompare(b, 'fr'));
    const localitiesOf = (p, c) => cascade[p]?.[c] || [];

    return {
      unit,
      setUnit,
      toggleUnit: () => setUnit((u) => (u === '°C' ? '°F' : '°C')),
      localities,
      cascade,
      provinces,
      communesOf,
      localitiesOf,
      locality,
      setLocality,
      localityId: locality?.id ?? null,
      localityLabel: locality ? `${locality.name}, ${locality.commune}` : '…',
      loading: !ready && !loadError,
      error: loadError,
    };
  }, [unit, localities, locality, setLocality, ready, loadError]);

  return <UserPrefsContext.Provider value={value}>{children}</UserPrefsContext.Provider>;
}

export function useUserPrefs() {
  const ctx = useContext(UserPrefsContext);
  if (!ctx) throw new Error('useUserPrefs doit être utilisé dans UserPrefsProvider');
  return ctx;
}

/** Vrai si un jeton de session est présent (routes favorites / notifications). */
export function isAuthed() {
  return Boolean(localStorage.getItem('token'));
}
