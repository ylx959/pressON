'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { getClient, onDataChange, type Services } from '@/lib/data-client';

export type DataState<T> =
  | { status: 'loading'; data: undefined; error: undefined }
  | { status: 'ready'; data: T; error: undefined }
  | { status: 'error'; data: undefined; error: Error };

/**
 * Reads data through the client and refetches whenever any write happens (this tab or
 * another). `deps` re-runs the query when its inputs change.
 */
export function useData<T>(query: (client: Services) => Promise<T>, deps: readonly unknown[] = []): DataState<T> {
  const [state, setState] = useState<DataState<T>>({ status: 'loading', data: undefined, error: undefined });
  const queryRef = useRef(query);
  useEffect(() => {
    queryRef.current = query;
  });

  const load = useCallback(() => {
    let cancelled = false;
    queryRef
      .current(getClient())
      .then((data) => !cancelled && setState({ status: 'ready', data, error: undefined }))
      .catch((error: unknown) => {
        if (!cancelled)
          setState({ status: 'error', data: undefined, error: error instanceof Error ? error : new Error(String(error)) });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancel = load();
    const unsubscribe = onDataChange(() => {
      cancel();
      cancel = load();
    });
    return () => {
      cancel();
      unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load, ...deps]);

  return state;
}

/** Current time, refreshed every `intervalMs` so "now" views stay honest. */
export function useNow(intervalMs = 60_000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
