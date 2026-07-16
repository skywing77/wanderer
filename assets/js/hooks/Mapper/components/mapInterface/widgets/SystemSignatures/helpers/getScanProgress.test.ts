import { getScanProgress } from './getScanProgress';
import { ExtendedSystemSignature, SignatureGroup, SignatureKind } from '@/hooks/Mapper/types';

const makeSig = (overrides: Partial<ExtendedSystemSignature>): ExtendedSystemSignature =>
  ({
    eve_id: 'ABC-123',
    kind: SignatureKind.CosmicSignature,
    name: '',
    group: SignatureGroup.CosmicSignature,
    type: '',
    ...overrides,
  }) as ExtendedSystemSignature;

describe('getScanProgress', () => {
  it('returns 100% with zero total when there are no signatures', () => {
    expect(getScanProgress([])).toEqual({ scanned: 0, total: 0, percent: 100 });
  });

  it('counts unresolved cosmic signatures (no group yet) as not scanned', () => {
    const sigs = [makeSig({ eve_id: 'AAA-001' }), makeSig({ eve_id: 'BBB-002' })];
    expect(getScanProgress(sigs)).toEqual({ scanned: 0, total: 2, percent: 0 });
  });

  it('counts a signature with a resolved group as scanned, even without a final name', () => {
    const sigs = [
      makeSig({ eve_id: 'AAA-001', group: SignatureGroup.Wormhole, name: '' }),
      makeSig({ eve_id: 'BBB-002' }),
    ];
    expect(getScanProgress(sigs)).toEqual({ scanned: 1, total: 2, percent: 50 });
  });

  it('excludes signatures pending lazy deletion from the total', () => {
    const sigs = [
      makeSig({ eve_id: 'AAA-001', group: SignatureGroup.Wormhole, name: 'Test Site' }),
      makeSig({ eve_id: 'BBB-002', deleted: true }),
    ];
    expect(getScanProgress(sigs)).toEqual({ scanned: 1, total: 1, percent: 100 });
  });

  it('rounds the percentage to the nearest whole number', () => {
    const sigs = [
      makeSig({ eve_id: 'AAA-001', group: SignatureGroup.Wormhole, name: 'Test Site' }),
      makeSig({ eve_id: 'BBB-002' }),
      makeSig({ eve_id: 'CCC-003' }),
    ];
    expect(getScanProgress(sigs).percent).toBe(33);
  });

  it('reports 100% when every signature is fully resolved', () => {
    const sigs = [
      makeSig({ eve_id: 'AAA-001', group: SignatureGroup.CombatSite, name: 'Combat Site' }),
      makeSig({ eve_id: 'BBB-002', group: SignatureGroup.DataSite, name: 'Data Site' }),
    ];
    expect(getScanProgress(sigs)).toEqual({ scanned: 2, total: 2, percent: 100 });
  });
});
