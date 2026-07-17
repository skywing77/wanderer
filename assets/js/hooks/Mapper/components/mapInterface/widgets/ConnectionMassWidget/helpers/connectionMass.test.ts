import { MassState } from '@/hooks/Mapper/types/connection.ts';
import {
  formatSignedMassTons,
  getFilledGaugeSegments,
  getLatestPassageMassKg,
  getMassGaugeLevel,
  getMassGaugePercent,
  getPageCount,
  getPaginationLabel,
  paginateItems,
  sumPassagesMassKg,
} from './connectionMass.ts';

import type { Passage } from '@/hooks/Mapper/types/connectionPassages.ts';

type TestPassage = Pick<Passage, 'mass' | 'ship' | 'inserted_at'>;

const makePassage = (mass: number | null, insertedAt: string, shipMass = '1000000'): TestPassage => ({
  mass,
  inserted_at: insertedAt,
  ship: {
    ship_name: '',
    ship_type_id: 1,
    ship_type_info: { name: 'Ship', mass: shipMass },
  } as Passage['ship'],
});

describe('sumPassagesMassKg', () => {
  it('sums the recorded mass across passages', () => {
    const passages = [makePassage(1_000, '2026-01-01T00:00:00Z'), makePassage(2_000, '2026-01-02T00:00:00Z')];
    expect(sumPassagesMassKg(passages)).toBe(3_000);
  });

  it('falls back to the ship static mass when a passage has no recorded mass', () => {
    const passages = [makePassage(null, '2026-01-01T00:00:00Z', '5000000')];
    expect(sumPassagesMassKg(passages)).toBe(5_000_000);
  });

  it('returns 0 for an empty log', () => {
    expect(sumPassagesMassKg([])).toBe(0);
  });
});

describe('getLatestPassageMassKg', () => {
  it('returns undefined when there is no log', () => {
    expect(getLatestPassageMassKg([])).toBeUndefined();
  });

  it('picks the most recently inserted passage regardless of input order', () => {
    const passages = [
      makePassage(1_000, '2026-01-01T00:00:00Z'),
      makePassage(9_000, '2026-01-03T00:00:00Z'),
      makePassage(5_000, '2026-01-02T00:00:00Z'),
    ];
    expect(getLatestPassageMassKg(passages)).toBe(9_000);
  });
});

describe('formatSignedMassTons', () => {
  it('formats kg as negative comma-grouped tonnes', () => {
    expect(formatSignedMassTons(1_400_000)).toBe('-1,400 t');
  });

  it('handles values already expressed as negative kg', () => {
    expect(formatSignedMassTons(-15_500_000)).toBe('-15,500 t');
  });

  it('rounds to the nearest tonne', () => {
    expect(formatSignedMassTons(1_400_499)).toBe('-1,400 t');
  });
});

describe('getMassGaugePercent / getMassGaugeLevel', () => {
  it('maps normal to a full gauge', () => {
    expect(getMassGaugePercent(MassState.normal)).toBe(100);
    expect(getMassGaugeLevel(MassState.normal)).toBe('normal');
  });

  it('maps half to a half gauge', () => {
    expect(getMassGaugePercent(MassState.half)).toBe(50);
    expect(getMassGaugeLevel(MassState.half)).toBe('half');
  });

  it('maps verge to a low gauge', () => {
    expect(getMassGaugePercent(MassState.verge)).toBe(15);
    expect(getMassGaugeLevel(MassState.verge)).toBe('verge');
  });

  it('reports unknown/0 when there is no connection selected', () => {
    expect(getMassGaugePercent(undefined)).toBe(0);
    expect(getMassGaugeLevel(undefined)).toBe('unknown');
  });
});

describe('getFilledGaugeSegments', () => {
  it('fills all segments at 100%', () => {
    expect(getFilledGaugeSegments(100, 10)).toBe(10);
  });

  it('fills half the segments at 50%', () => {
    expect(getFilledGaugeSegments(50, 10)).toBe(5);
  });

  it('clamps out-of-range percentages', () => {
    expect(getFilledGaugeSegments(-20, 10)).toBe(0);
    expect(getFilledGaugeSegments(200, 10)).toBe(10);
  });

  it('returns 0 for a non-positive segment count', () => {
    expect(getFilledGaugeSegments(50, 0)).toBe(0);
  });
});

describe('pagination helpers', () => {
  const items = Array.from({ length: 12 }, (_, i) => i);

  it('paginateItems slices the requested page', () => {
    expect(paginateItems(items, 0, 5)).toEqual([0, 1, 2, 3, 4]);
    expect(paginateItems(items, 1, 5)).toEqual([5, 6, 7, 8, 9]);
    expect(paginateItems(items, 2, 5)).toEqual([10, 11]);
  });

  it('getPageCount rounds up and never reports fewer than 1 page', () => {
    expect(getPageCount(12, 5)).toBe(3);
    expect(getPageCount(0, 5)).toBe(1);
  });

  it('getPaginationLabel formats the Pathfinder "X - Y of Z" label', () => {
    expect(getPaginationLabel(0, 5, 12)).toBe('1 - 5 of 12');
    expect(getPaginationLabel(2, 5, 12)).toBe('11 - 12 of 12');
    expect(getPaginationLabel(0, 5, 0)).toBe('0 - 0 of 0');
  });
});
