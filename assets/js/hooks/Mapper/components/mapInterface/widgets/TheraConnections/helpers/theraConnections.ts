import { TheraConnectionRaw } from '../types.ts';

/**
 * Pure helpers for the Thera Connections widget (P6-4).
 *
 * Everything shown by the widget must be derivable from the cached EVE-Scout
 * data documented in docs/ui-port/notes/P6-2-thera-research.md. The backend
 * fetchers keep only a coarse binary lifetime bucket (`time_status`:
 * 0 = remaining < 2h, 1 = otherwise) and a 3-value ship size, so the labels
 * below expose exactly those buckets - no finer-grained hour values are
 * fabricated.
 */

export type TheraLifetime = {
  label: string;
  critical: boolean;
};

/**
 * Maps the fetchers' binary `time_status` to a display label.
 * `_get_time_status/1` in thera_data_fetcher.ex: remaining_hours < 2 -> 0.
 */
export const getLifetimeLabel = (timeStatus: number): TheraLifetime | null => {
  if (timeStatus === 0) {
    return { label: '< 2h', critical: true };
  }

  if (timeStatus === 1) {
    return { label: 'stable', critical: false };
  }

  return null;
};

/**
 * Maps the fetchers' `ship_size_type` to a label.
 * `_get_ship_size/1`: small -> 0, medium/large -> 1, xlarge -> 2.
 */
export const getShipSizeLabel = (shipSizeType: number): string => {
  switch (shipSizeType) {
    case 0:
      return 'S';
    case 1:
      return 'M/L';
    case 2:
      return 'XL';
    default:
      return '';
  }
};

export type TheraRow = {
  id: string;
  security: string | null;
  systemName: string;
  regionName: string;
  classTitle: string | null;
  systemClass: number | null;
  shipSize: string;
  lifetime: TheraLifetime | null;
};

/**
 * Normalizes a raw connection into a display row. The backend returns an
 * empty `system_static_info` object on a static-cache miss, so every static
 * field falls back rather than crashing; the raw solar system id doubles as
 * the display name in that case (real data, never a placeholder value).
 */
export const toTheraRow = (raw: TheraConnectionRaw): TheraRow => {
  const info = raw.system_static_info ?? {};

  return {
    id: raw.solar_system_id,
    security: info.security ?? null,
    systemName: info.solar_system_name ?? raw.solar_system_id,
    regionName: info.region_name ?? '',
    classTitle: info.class_title ?? null,
    systemClass: info.system_class ?? null,
    shipSize: getShipSizeLabel(raw.ship_size_type),
    lifetime: getLifetimeLabel(raw.time_status),
  };
};

/** Stable presentation order: by system name, ascending. */
export const sortTheraRows = (rows: TheraRow[]): TheraRow[] =>
  [...rows].sort((a, b) => a.systemName.localeCompare(b.systemName));
