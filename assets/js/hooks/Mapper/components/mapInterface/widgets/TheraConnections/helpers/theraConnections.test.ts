import { getLifetimeLabel, getShipSizeLabel, sortTheraRows, toTheraRow } from './theraConnections.ts';
import { TheraConnectionRaw } from '../types.ts';

describe('getLifetimeLabel', () => {
  it('marks time_status 0 as the critical "< 2h" bucket', () => {
    expect(getLifetimeLabel(0)).toEqual({ label: '< 2h', critical: true });
  });

  it('marks time_status 1 as stable without inventing an upper bound', () => {
    expect(getLifetimeLabel(1)).toEqual({ label: 'stable', critical: false });
  });

  it('returns null for values outside the fetcher contract instead of inventing a label', () => {
    expect(getLifetimeLabel(2)).toBeNull();
    expect(getLifetimeLabel(-1)).toBeNull();
  });
});

describe('getShipSizeLabel', () => {
  it('maps the three fetcher ship size buckets', () => {
    expect(getShipSizeLabel(0)).toBe('S');
    expect(getShipSizeLabel(1)).toBe('M/L');
    expect(getShipSizeLabel(2)).toBe('XL');
  });

  it('returns an empty string for unknown values', () => {
    expect(getShipSizeLabel(3)).toBe('');
    expect(getShipSizeLabel(-1)).toBe('');
  });
});

describe('toTheraRow', () => {
  const raw: TheraConnectionRaw = {
    solar_system_id: '30000142',
    system_static_info: {
      solar_system_name: 'Jita',
      region_name: 'The Forge',
      security: '0.9',
      class_title: '0.9',
      system_class: 0,
    },
    mass_status: 0,
    time_status: 1,
    ship_size_type: 2,
  };

  it('projects static info and status buckets into a display row', () => {
    expect(toTheraRow(raw)).toEqual({
      id: '30000142',
      security: '0.9',
      systemName: 'Jita',
      regionName: 'The Forge',
      classTitle: '0.9',
      systemClass: 0,
      shipSize: 'XL',
      lifetime: { label: 'stable', critical: false },
    });
  });

  it('falls back to the raw system id when static info is missing', () => {
    const row = toTheraRow({ ...raw, system_static_info: {} });

    expect(row.systemName).toBe('30000142');
    expect(row.security).toBeNull();
    expect(row.regionName).toBe('');
    expect(row.classTitle).toBeNull();
    expect(row.systemClass).toBeNull();
  });
});

describe('sortTheraRows', () => {
  it('sorts by system name ascending without mutating the input', () => {
    const rows = [
      toTheraRow({
        solar_system_id: '2',
        system_static_info: { solar_system_name: 'Rens' },
        mass_status: 0,
        time_status: 1,
        ship_size_type: 1,
      }),
      toTheraRow({
        solar_system_id: '1',
        system_static_info: { solar_system_name: 'Amarr' },
        mass_status: 0,
        time_status: 1,
        ship_size_type: 1,
      }),
    ];

    const sorted = sortTheraRows(rows);

    expect(sorted.map(x => x.systemName)).toEqual(['Amarr', 'Rens']);
    expect(rows.map(x => x.systemName)).toEqual(['Rens', 'Amarr']);
  });
});
