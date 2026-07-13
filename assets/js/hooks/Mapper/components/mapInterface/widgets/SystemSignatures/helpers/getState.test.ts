import { getState } from './getState';
import { UNKNOWN_SIGNATURE_NAME } from '@/hooks/Mapper/helpers';
import { SignatureGroup, SystemSignature } from '@/hooks/Mapper/types';

describe('getState', () => {
  const mockSignaturesMatch: string[] = []; // This parameter is not used in the function

  it('should return 0 if group is undefined', () => {
    const newSig: SystemSignature = { id: '1', name: 'Test Sig', group: undefined } as SystemSignature;
    expect(getState(mockSignaturesMatch, newSig)).toBe(0);
  });

  it('should return 0 if group is CosmicSignature', () => {
    const newSig: SystemSignature = {
      id: '1',
      name: 'Test Sig',
      group: SignatureGroup.CosmicSignature,
    } as SystemSignature;
    expect(getState(mockSignaturesMatch, newSig)).toBe(0);
  });

  it('should return 1 if group is not CosmicSignature and name is undefined', () => {
    const newSig: SystemSignature = { id: '1', name: undefined, group: SignatureGroup.Wormhole } as SystemSignature;
    expect(getState(mockSignaturesMatch, newSig)).toBe(1);
  });

  it('should return 1 if group is not CosmicSignature and name is empty', () => {
    const newSig: SystemSignature = { id: '1', name: '', group: SignatureGroup.Wormhole } as SystemSignature;
    expect(getState(mockSignaturesMatch, newSig)).toBe(1);
  });

  it('should return 1 if group is not CosmicSignature and name is UNKNOWN_SIGNATURE_NAME', () => {
    const newSig: SystemSignature = {
      id: '1',
      name: UNKNOWN_SIGNATURE_NAME,
      group: SignatureGroup.Wormhole,
    } as SystemSignature;
    expect(getState(mockSignaturesMatch, newSig)).toBe(1);
  });

  it('should return 2 if group is not CosmicSignature and name is a non-empty string', () => {
    const newSig: SystemSignature = { id: '1', name: 'Custom Name', group: SignatureGroup.Wormhole } as SystemSignature;
    expect(getState(mockSignaturesMatch, newSig)).toBe(2);
  });

  // States 0, 1, and 2 exhaust the current inputs; -1 is only the initialization sentinel.
  it('should handle other valid signature groups correctly, leading to state 2 with a valid name', () => {
    const newSig: SystemSignature = {
      id: '1',
      name: 'Combat Site',
      group: SignatureGroup.CombatSite,
    } as SystemSignature;
    expect(getState(mockSignaturesMatch, newSig)).toBe(2);
  });

  it('should handle other valid signature groups correctly, leading to state 1 with an empty name', () => {
    const newSig: SystemSignature = { id: '1', name: '', group: SignatureGroup.DataSite } as SystemSignature;
    expect(getState(mockSignaturesMatch, newSig)).toBe(1);
  });
});
