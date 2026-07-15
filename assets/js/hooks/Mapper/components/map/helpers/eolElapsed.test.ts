import { formatEolElapsed } from './eolElapsed';

describe('formatEolElapsed', () => {
  const base = new Date('2026-07-15T00:00:00.000Z').getTime();

  it('returns empty string for missing or invalid input', () => {
    expect(formatEolElapsed(null, base)).toBe('');
    expect(formatEolElapsed(undefined, base)).toBe('');
    expect(formatEolElapsed('not-a-date', base)).toBe('');
  });

  it('shows only seconds under a minute', () => {
    const marked = new Date(base - 47 * 1000).toISOString();
    expect(formatEolElapsed(marked, base)).toBe('47s');
  });

  it('shows minutes and zero-padded seconds under an hour', () => {
    const marked = new Date(base - (6 * 60 + 47) * 1000).toISOString();
    expect(formatEolElapsed(marked, base)).toBe('6m 47s');
  });

  it('shows hours and zero-padded minutes under a day', () => {
    const marked = new Date(base - (1 * 3600 + 45 * 60 + 34) * 1000).toISOString();
    expect(formatEolElapsed(marked, base)).toBe('1h 45m');
  });

  it('shows days and zero-padded hours beyond a day', () => {
    const marked = new Date(base - (1 * 86400 + 3 * 3600 + 6 * 60) * 1000).toISOString();
    expect(formatEolElapsed(marked, base)).toBe('1d 03h');
  });

  it('clamps a future timestamp to zero seconds', () => {
    const marked = new Date(base + 5000).toISOString();
    expect(formatEolElapsed(marked, base)).toBe('0s');
  });

  it('defaults nowMs to the current time', () => {
    const marked = new Date(Date.now() - 30 * 1000).toISOString();
    // Allow a small window for execution time.
    expect(formatEolElapsed(marked)).toMatch(/^3[0-1]s$/);
  });
});
