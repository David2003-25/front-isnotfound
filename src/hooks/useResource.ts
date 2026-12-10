import { useCallback, useEffect, useState } from 'react';
import { httpClient } from '../services/httpClient';

const loadUrl = <T,>(url: string, signal: AbortSignal) => httpClient<T>(url, { signal });

export function useResource<T>(key: string | null, load: (key: string, signal: AbortSignal) => Promise<T> = loadUrl) {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState<{ key: string; version: number; data: T | null; error: string } | null>(null);
  const reload = useCallback(() => setVersion(current => current + 1), []);

  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    void load(key, controller.signal).then(data => {
      if (!controller.signal.aborted) setResult({ key, version, data, error: '' });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) {
        setResult({ key, version, data: null, error: error instanceof Error ? error.message : 'Error de consulta' });
      }
    });
    return () => controller.abort();
  }, [key, load, version]);

  const current = result && result.key === key && result.version === version ? result : null;
  return { data: current?.data ?? null, error: current?.error ?? '', loading: !!key && !current, reload };
}
