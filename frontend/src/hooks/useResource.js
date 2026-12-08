import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Chargement d'une ressource backend.
 * `deps` = valeurs qui déclenchent un nouveau chargement (ex. [localityId]).
 * Contrairement à useFetch, on ne passe PAS une flèche inline sans dépendances
 * (sinon la promesse se relance à chaque rendu).
 *
 *   const { data, loading, error, reload } = useResource(
 *     () => getWeather(id),
 *     [id]
 *   );
 */
export default function useResource(fetcher, deps = []) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await fetcherRef.current());
    } catch (e) {
      setError(e.response?.data?.message || e.message || 'Erreur réseau');
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const value = await fetcherRef.current();
        if (alive) setData(value);
      } catch (e) {
        if (alive) setError(e.response?.data?.message || e.message || 'Erreur réseau');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reload]);

  return { data, error, loading, reload };
}
