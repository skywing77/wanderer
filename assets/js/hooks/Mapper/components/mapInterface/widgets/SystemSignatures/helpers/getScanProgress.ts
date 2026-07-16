import { ExtendedSystemSignature, SystemSignature } from '@/hooks/Mapper/types';
import { getState } from './getState';

export interface ScanProgress {
  scanned: number;
  total: number;
  percent: number;
}

/**
 * Mirrors the real Pathfinder Signatures header gauge (see
 * docs/ui-port/reference/REAL-UI-OBSERVATIONS.md §10f: "스캔 진행률 게이지").
 *
 * The signature payload (`SystemSignature` in types/signatures.ts) has no
 * server-side probe-strength/percentage field, so a literal per-signature scan
 * percentage cannot be reproduced. What *is* available on every signature is
 * whether it has been resolved past the raw "Cosmic Signature" probe result
 * (`getState` > 0 once `group` is known) - this is the same signal the widget
 * already uses to decide when an incoming paste should upgrade a row
 * (`getActualSigs.ts`). Aggregating that existing signal across the list gives
 * a "how much of what I've scanned so far is identified" percentage that is
 * fully backed by real data, with no fabricated values.
 *
 * Pending-deletion rows (`deleted: true`, still visible during the lazy-delete
 * undo window) are excluded so the gauge reflects the signatures the user is
 * actually keeping.
 */
export const getScanProgress = (signatures: ExtendedSystemSignature[]): ScanProgress => {
  const activeSignatures = signatures.filter(sig => !sig.deleted);
  const total = activeSignatures.length;

  if (total === 0) {
    return { scanned: 0, total: 0, percent: 100 };
  }

  const scanned = activeSignatures.filter(sig => getState([], sig as SystemSignature) > 0).length;
  const percent = Math.round((scanned / total) * 100);

  return { scanned, total, percent };
};
