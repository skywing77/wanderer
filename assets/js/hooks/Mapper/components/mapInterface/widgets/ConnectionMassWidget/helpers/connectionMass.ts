import { MassState } from '@/hooks/Mapper/types/connection.ts';
import { Passage } from '@/hooks/Mapper/types/connectionPassages.ts';

/**
 * Pure helpers for the Pathfinder-theme Connection Mass widget (P6-1).
 *
 * Wanderer does not track a specific wormhole "type" per connection - only
 * the discrete `mass_status` bucket (normal/half/verge) that already drives
 * the map edge coloring (`SolarSystemEdge`). An exact Total mass / Mass left
 * in tonnes is therefore not available from any existing event, which
 * matches the real Pathfinder reference screenshot used for this task (an
 * unidentified wormhole type shows `Total mass` / `Mass left` as literal
 * `undefined`). Nothing here fabricates those two values - callers should
 * render them as the red "undefined" state per the reference spec.
 *
 * `Logged mass` (the running total of everything recorded against the
 * connection) and `Ship mass` (the most recent single passage) ARE backed by
 * real data already returned by the existing `get_passages` event, so those
 * are computed here.
 */

type MassBearingPassage = Pick<Passage, 'mass' | 'ship'>;
type TimedPassage = Pick<Passage, 'mass' | 'ship' | 'inserted_at'>;

/**
 * Mass (kg) carried by a single passage, falling back to the ship's static
 * mass when nobody recorded an explicit measured mass. Mirrors the same
 * fallback used by the existing Connections dialog (`getPassageMass`).
 */
export const getPassageMassKg = (passage: MassBearingPassage): number =>
  passage.mass ?? parseInt(passage.ship.ship_type_info.mass, 10);

/** Sums the mass (kg) logged across all passages of a connection. */
export const sumPassagesMassKg = (passages: MassBearingPassage[]): number =>
  passages.reduce((total, passage) => total + getPassageMassKg(passage), 0);

/**
 * Mass (kg) of the most recently logged passage ("Ship mass" in the P6-1
 * spec), or `undefined` when nothing has been logged yet. Sorts defensively
 * by `inserted_at` rather than assuming caller order.
 */
export const getLatestPassageMassKg = (passages: TimedPassage[]): number | undefined => {
  if (passages.length === 0) {
    return undefined;
  }

  const [latest] = [...passages].sort((a, b) => new Date(b.inserted_at).getTime() - new Date(a.inserted_at).getTime());

  return getPassageMassKg(latest);
};

/**
 * Formats a kg mass value the way the Pathfinder connection module shows
 * Logged/Ship mass: a leading minus sign (both fields represent mass
 * consumed from the connection), comma-grouped tonnes, and a " t" suffix -
 * e.g. `formatSignedMassTons(1_400_000)` -> "-1,400 t".
 */
export const formatSignedMassTons = (massKg: number): string => {
  const tons = Math.round(Math.abs(massKg) / 1000);
  return `-${tons.toLocaleString('en-US')} t`;
};

export type MassGaugeLevel = 'normal' | 'half' | 'verge' | 'unknown';

/** Maps the existing `mass_status` enum to a rough remaining-capacity percent. */
const MASS_GAUGE_PERCENT_BY_STATUS: Record<MassState, number> = {
  [MassState.normal]: 100,
  [MassState.half]: 50,
  [MassState.verge]: 15,
};

/**
 * Gauge fill percent (0-100) for the "Wormhole" row's segmented bar. Backed
 * entirely by the connection's existing `mass_status` bucket - there is no
 * fabricated tonnage math here. `undefined` (unknown connection/status)
 * reports 0.
 */
export const getMassGaugePercent = (massStatus: MassState | undefined): number =>
  massStatus === undefined ? 0 : (MASS_GAUGE_PERCENT_BY_STATUS[massStatus] ?? 0);

/** Named level for the gauge, used to pick a color in the widget. */
export const getMassGaugeLevel = (massStatus: MassState | undefined): MassGaugeLevel => {
  switch (massStatus) {
    case MassState.normal:
      return 'normal';
    case MassState.half:
      return 'half';
    case MassState.verge:
      return 'verge';
    default:
      return 'unknown';
  }
};

/**
 * Splits a gauge into `segmentCount` equal blocks and reports how many
 * should render as "filled" for the given percent (0-100).
 */
export const getFilledGaugeSegments = (percent: number, segmentCount: number): number => {
  if (segmentCount <= 0) {
    return 0;
  }

  const clamped = Math.min(100, Math.max(0, percent));
  return Math.round((clamped / 100) * segmentCount);
};

/** Slices `items` into 0-indexed pages of `pageSize` entries. */
export const paginateItems = <T>(items: T[], page: number, pageSize: number): T[] => {
  if (pageSize <= 0) {
    return items;
  }

  const start = page * pageSize;
  return items.slice(start, start + pageSize);
};

/** Total number of pages needed to show `total` items, minimum 1. */
export const getPageCount = (total: number, pageSize: number): number =>
  pageSize <= 0 ? 1 : Math.max(1, Math.ceil(total / pageSize));

/** Formats the Pathfinder-style "1 - N of N" pagination label. */
export const getPaginationLabel = (page: number, pageSize: number, total: number): string => {
  if (total === 0) {
    return '0 - 0 of 0';
  }

  const start = page * pageSize + 1;
  const end = Math.min(total, start + pageSize - 1);
  return `${start} - ${end} of ${total}`;
};
