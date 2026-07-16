import { formatAverageSecurity, getAverageRouteSecurity, parseSystemSecurity } from './routeSecurity';

describe('parseSystemSecurity', () => {
  it('parses valid security strings', () => {
    expect(parseSystemSecurity('0.5')).toBe(0.5);
    expect(parseSystemSecurity('-0.3')).toBe(-0.3);
    expect(parseSystemSecurity('1.0')).toBe(1.0);
    expect(parseSystemSecurity('-1.0')).toBe(-1.0);
  });

  it('returns undefined for missing or empty input', () => {
    expect(parseSystemSecurity(undefined)).toBeUndefined();
    expect(parseSystemSecurity(null)).toBeUndefined();
    expect(parseSystemSecurity('')).toBeUndefined();
  });

  it('returns undefined for non-numeric input', () => {
    expect(parseSystemSecurity('n/a')).toBeUndefined();
  });
});

describe('getAverageRouteSecurity', () => {
  it('returns undefined for empty or missing system lists', () => {
    expect(getAverageRouteSecurity(undefined)).toBeUndefined();
    expect(getAverageRouteSecurity([])).toBeUndefined();
  });

  it('averages the security of every resolved system', () => {
    // Matches the reference observation: a 32-jump route averaging to 0.45.
    const systems = [{ security: '0.5' }, { security: '0.4' }];
    expect(getAverageRouteSecurity(systems)).toBeCloseTo(0.45);
  });

  it('skips unresolved (undefined/null) hops instead of treating them as zero', () => {
    const systems = [{ security: '0.5' }, undefined, null, { security: '0.5' }];
    expect(getAverageRouteSecurity(systems)).toBeCloseTo(0.5);
  });

  it('skips entries with unparseable security values', () => {
    const systems = [{ security: '0.6' }, { security: undefined }, { security: 'n/a' }];
    expect(getAverageRouteSecurity(systems)).toBeCloseTo(0.6);
  });

  it('returns undefined when nothing in the list has a parseable security value', () => {
    const systems = [undefined, { security: undefined }, null];
    expect(getAverageRouteSecurity(systems)).toBeUndefined();
  });

  it('handles negative-security (low/null-sec and wormhole) systems', () => {
    const systems = [{ security: '-1.0' }, { security: '-0.5' }, { security: '0.0' }];
    expect(getAverageRouteSecurity(systems)).toBeCloseTo(-0.5);
  });
});

describe('formatAverageSecurity', () => {
  it('formats to 2 decimal places', () => {
    expect(formatAverageSecurity(0.45)).toBe('0.45');
    expect(formatAverageSecurity(0.5)).toBe('0.50');
    expect(formatAverageSecurity(-0.3)).toBe('-0.30');
  });

  it('returns an empty string when there is nothing to show', () => {
    expect(formatAverageSecurity(undefined)).toBe('');
    expect(formatAverageSecurity(Number.NaN)).toBe('');
  });
});
