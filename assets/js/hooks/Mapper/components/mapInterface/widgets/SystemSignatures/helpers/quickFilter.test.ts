import {
  applyQuickFilter,
  getQuickFilterOptions,
  getQuickFilterValue,
  QUICK_FILTER_ALL,
  QUICK_FILTER_MIXED,
} from './quickFilter';
import { DEFAULT_SIGNATURE_SETTINGS, SETTINGS_KEYS } from '@/hooks/Mapper/constants/signatures';

describe('quickFilter', () => {
  describe('getQuickFilterOptions', () => {
    it('exposes an "All" option plus one option per filterable flag', () => {
      const options = getQuickFilterOptions();
      expect(options[0]).toEqual({ label: 'All', value: QUICK_FILTER_ALL });
      expect(options.some(o => o.value === SETTINGS_KEYS.WORMHOLE)).toBe(true);
      expect(options.some(o => o.value === SETTINGS_KEYS.COMBAT_SITE)).toBe(true);
    });

    it('marks the mixed option as disabled (not user-selectable)', () => {
      const mixed = getQuickFilterOptions().find(o => o.value === QUICK_FILTER_MIXED);
      expect(mixed?.disabled).toBe(true);
    });
  });

  describe('getQuickFilterValue', () => {
    it('reports "all" when every filter flag is enabled (the default)', () => {
      expect(getQuickFilterValue(DEFAULT_SIGNATURE_SETTINGS)).toBe(QUICK_FILTER_ALL);
    });

    it('reports the single active key when only one flag is enabled', () => {
      const settings = { ...DEFAULT_SIGNATURE_SETTINGS, ...applyQuickFilter(SETTINGS_KEYS.WORMHOLE) };
      expect(getQuickFilterValue(settings)).toBe(SETTINGS_KEYS.WORMHOLE);
    });

    it('reports "mixed" for an arbitrary combination set via the deeper settings dialog', () => {
      const settings = { ...DEFAULT_SIGNATURE_SETTINGS, [SETTINGS_KEYS.WORMHOLE]: false };
      expect(getQuickFilterValue(settings)).toBe(QUICK_FILTER_MIXED);
    });
  });

  describe('applyQuickFilter', () => {
    it('"all" enables every filterable flag', () => {
      const patch = applyQuickFilter(QUICK_FILTER_ALL);
      expect(patch[SETTINGS_KEYS.WORMHOLE]).toBe(true);
      expect(patch[SETTINGS_KEYS.COMBAT_SITE]).toBe(true);
      expect(patch[SETTINGS_KEYS.COSMIC_ANOMALY]).toBe(true);
    });

    it('a specific value isolates exactly that flag and disables the rest', () => {
      const patch = applyQuickFilter(SETTINGS_KEYS.COMBAT_SITE);
      expect(patch[SETTINGS_KEYS.COMBAT_SITE]).toBe(true);
      expect(patch[SETTINGS_KEYS.WORMHOLE]).toBe(false);
      expect(patch[SETTINGS_KEYS.SHIP]).toBe(false);
    });

    it('"mixed" is a no-op patch (mixed is not user-selectable)', () => {
      expect(applyQuickFilter(QUICK_FILTER_MIXED)).toEqual({});
    });
  });
});
