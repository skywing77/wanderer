import { SETTINGS_KEYS, SignatureSettingsType } from '@/hooks/Mapper/constants/signatures';
import { SIGNATURE_SETTINGS } from '../constants';

export const QUICK_FILTER_ALL = 'all';
export const QUICK_FILTER_MIXED = 'mixed';

export interface QuickFilterOption {
  label: string;
  value: string;
  disabled?: boolean;
}

// The same 13 kind/group flags already used by the settings dialog
// (SIGNATURE_SETTINGS.filterFlags) - this feature reuses that existing filter
// state rather than introducing a parallel one.
const FILTER_KEYS = SIGNATURE_SETTINGS.filterFlags.map(f => f.key);

/**
 * Options for the Pathfinder "Show [All ▾]" quick filter dropdown
 * (docs/ui-port/reference/REAL-UI-OBSERVATIONS.md §6/§10f). "Mixed" is not
 * user-selectable - it only appears as the dropdown's displayed value when
 * the underlying settings are in a combination the dropdown can't name.
 */
export const getQuickFilterOptions = (): QuickFilterOption[] => [
  { label: 'All', value: QUICK_FILTER_ALL },
  ...SIGNATURE_SETTINGS.filterFlags.map(f => ({
    label: f.name.replace(/^Show /, ''),
    value: f.key as string,
  })),
  { label: 'Mixed', value: QUICK_FILTER_MIXED, disabled: true },
];

/**
 * Derives the dropdown's current value from the live settings object:
 * - every filter flag enabled -> "all"
 * - exactly one filter flag enabled -> that flag's key
 * - anything else (set up via the deeper settings dialog) -> "mixed"
 */
export const getQuickFilterValue = (settings: SignatureSettingsType): string => {
  const activeKeys = FILTER_KEYS.filter(key => settings[key]);

  if (activeKeys.length === FILTER_KEYS.length) {
    return QUICK_FILTER_ALL;
  }

  if (activeKeys.length === 1) {
    return activeKeys[0] as string;
  }

  return QUICK_FILTER_MIXED;
};

/**
 * Builds the settings patch for a quick filter selection. Returns a Partial
 * so callers can hand it straight to the existing `settingsSignaturesUpdate`
 * setter (which merges patches onto the previous settings) without needing
 * the full settings object.
 */
export const applyQuickFilter = (value: string): Partial<SignatureSettingsType> => {
  if (value === QUICK_FILTER_MIXED) {
    return {};
  }

  const patch: Partial<SignatureSettingsType> = {};
  FILTER_KEYS.forEach(key => {
    patch[key as SETTINGS_KEYS] = value === QUICK_FILTER_ALL ? true : key === value;
  });

  return patch;
};
