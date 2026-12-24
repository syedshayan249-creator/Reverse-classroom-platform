import { useCallback, useEffect, useRef, useState } from 'react';

// Loads data when a page opens. Returns { data, loading, error, reload }.
export default function useFetch(fetcher, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const latest = useRef(fetcher);
  latest.current = fetcher;

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await latest.current());
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { reload(); }, deps);

  return { data, loading, error, reload };
}
