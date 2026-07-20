import { useCallback, useEffect, useRef, useState } from 'react';
import { useMapRootState } from '@/hooks/Mapper/mapRootProvider';
import { OutCommand } from '@/hooks/Mapper/types';
import { TheraConnectionsResponse } from '../types.ts';

// The backend TheraDataFetcher/TurnurDataFetcher refresh their EVE-Scout
// cache every minute (docs/ui-port/notes/P6-2-thera-research.md), so polling
// faster than this cannot surface new data.
const THERA_REFRESH_INTERVAL_MS = 60_000;

export const useTheraConnections = () => {
  const { outCommand } = useMapRootState();
  const [data, setData] = useState<TheraConnectionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const ref = useRef({ outCommand });
  const mountedRef = useRef(false);
  const requestSequenceRef = useRef(0);
  ref.current = { outCommand };

  const refresh = useCallback(async () => {
    const requestSequence = ++requestSequenceRef.current;

    try {
      const response = await ref.current.outCommand<TheraConnectionsResponse>({
        type: OutCommand.getTheraConnections,
        data: {},
      });

      if (!mountedRef.current || requestSequence !== requestSequenceRef.current) {
        return;
      }

      setData(response);
      setError(null);
    } catch {
      if (!mountedRef.current || requestSequence !== requestSequenceRef.current) {
        return;
      }

      setError('Failed to load Thera connections');
    } finally {
      if (mountedRef.current && requestSequence === requestSequenceRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    refresh();

    const timer = setInterval(refresh, THERA_REFRESH_INTERVAL_MS);
    return () => {
      mountedRef.current = false;
      requestSequenceRef.current += 1;
      clearInterval(timer);
    };
  }, [refresh]);

  return { data, loading, error, refresh };
};
