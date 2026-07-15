const pad2 = (n: number) => String(n).padStart(2, '0');

/**
 * Compact "time since EOL was marked" label for the P5-7 hover badge.
 * Shows the two largest non-zero units, matching the pathfinder EOL overlay
 * (`6m 47s`, `1h 45m`, `1d 03h`). Returns an empty string for an invalid or
 * missing timestamp so callers can skip rendering.
 */
export const formatEolElapsed = (markedAt: string | null | undefined, nowMs: number = Date.now()): string => {
  if (!markedAt) {
    return '';
  }

  const startMs = new Date(markedAt).getTime();
  if (Number.isNaN(startMs)) {
    return '';
  }

  let seconds = Math.max(0, Math.floor((nowMs - startMs) / 1000));

  const days = Math.floor(seconds / 86400);
  seconds -= days * 86400;
  const hours = Math.floor(seconds / 3600);
  seconds -= hours * 3600;
  const minutes = Math.floor(seconds / 60);
  seconds -= minutes * 60;

  if (days > 0) {
    return `${days}d ${pad2(hours)}h`;
  }
  if (hours > 0) {
    return `${hours}h ${pad2(minutes)}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${pad2(seconds)}s`;
  }
  return `${seconds}s`;
};
