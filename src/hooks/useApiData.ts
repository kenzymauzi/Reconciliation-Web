/**
 * useApiData — generic fetch hook with loading/error/refetch
 * Used by all domain-specific hooks to avoid boilerplate.
 */
import { useState, useEffect, useCallback } from 'react';

export interface ApiState<T> {
  data: T;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useApiData<T>(
  fetcher: () => Promise<T>,
  defaultValue: T,
  deps: unknown[] = [],
): ApiState<T> {
  const [data, setData]       = useState<T>(defaultValue);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);

  const fetch = useCallback(() => {
    setLoading(true);
    setError(null);
    fetcher()
      .then(setData)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Unknown error'))
      .finally(() => setLoading(false));
  // deps spread intentionally — fetcher changes when callers pass new params
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => { fetch(); }, [fetch]);

  return { data, loading, error, refetch: fetch };
}
