import clsx from 'clsx';
import { useEffect, useState } from 'react';
import { useMapRootState } from '@/hooks/Mapper/mapRootProvider';
import { OutCommand } from '@/hooks/Mapper/types';
import classes from './TqStatus.module.scss';

// The backend tracker refreshes once a minute; polling faster is pointless.
const REFRESH_INTERVAL_MS = 60_000;

export type ServerStatusReply = {
  online: boolean;
  players: number;
};

const isServerStatusReply = (value: unknown): value is ServerStatusReply => {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return typeof candidate.online === 'boolean' && typeof candidate.players === 'number';
};

/**
 * P6-8: small Tranquility status chip for the Pathfinder header - green/red
 * dot + player count, fed by the existing `ServerStatusTracker` cache through
 * the `get_server_status` UI event (no new ESI traffic). Rendered only by the
 * Pathfinder branch of Topbar; Default keeps its LiveView sidebar indicator.
 */
export const TqStatus = () => {
  const { outCommand } = useMapRootState();
  const [status, setStatus] = useState<ServerStatusReply | null>(null);

  useEffect(() => {
    let disposed = false;

    const refresh = async () => {
      try {
        const reply = await outCommand<ServerStatusReply>({ type: OutCommand.getServerStatus, data: {} });
        if (!disposed && isServerStatusReply(reply)) {
          setStatus(reply);
        }
      } catch {
        // Transient push failure (e.g. socket reconnect) - keep the last
        // known status instead of flashing an error state.
      }
    };

    refresh();
    const timer = setInterval(refresh, REFRESH_INTERVAL_MS);

    return () => {
      disposed = true;
      clearInterval(timer);
    };
  }, [outCommand]);

  if (status === null) {
    return null;
  }

  return (
    <div
      className={classes.TqStatusRoot}
      title={`Tranquility: ${status.online ? 'online' : 'offline'}${status.online ? ` — ${status.players.toLocaleString('en-US')} players` : ''}`}
      data-testid="tq-status"
    >
      <span
        className={clsx(classes.Dot, status.online ? classes.DotOnline : classes.DotOffline)}
        data-testid="tq-status-dot"
      />
      <span className={classes.Label}>TQ</span>
      {status.online && <span className={classes.Players}>{status.players.toLocaleString('en-US')}</span>}
      {!status.online && <span className={classes.Offline}>offline</span>}
    </div>
  );
};
