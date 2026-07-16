import { getRowBackgroundColor } from './getRowBackgroundColor';

// The function under test folds `Date.prototype.getTimezoneOffset()` into its
// diff calculation. Pin it to UTC (0) for these tests so the assertions are
// deterministic regardless of the host machine's timezone - this only affects
// the test process, not the function itself.
describe('getRowBackgroundColor', () => {
  let offsetSpy: jest.SpyInstance;

  beforeAll(() => {
    offsetSpy = jest.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(0);
  });

  afterAll(() => {
    offsetSpy.mockRestore();
  });

  it('returns empty string when no date is given', () => {
    expect(getRowBackgroundColor(undefined)).toBe('');
  });

  it('returns empty string once older than the 10 minute threshold', () => {
    const old = new Date(Date.now() - 1000 * 60 * 60);
    expect(getRowBackgroundColor(old)).toBe('');
  });

  it('targets the default "ssc-header" class when no targetClass is given', () => {
    const justNow = new Date();
    expect(getRowBackgroundColor(justNow)).toContain('[&_.ssc-header]:text-amber-300');
  });

  it('targets a custom class so a second column can reuse the same freshness colors', () => {
    const justNow = new Date();
    const result = getRowBackgroundColor(justNow, 'ssc-updated');
    expect(result).toContain('[&_.ssc-updated]:text-amber-300');
    expect(result).not.toContain('ssc-header');
  });

  it('uses the lighter amber tier between 1 and 10 minutes', () => {
    const eightMinutesAgo = new Date(Date.now() - 1000 * 60 * 8);
    const result = getRowBackgroundColor(eightMinutesAgo, 'ssc-updated');
    expect(result).toContain('[&_.ssc-updated]:text-amber-500');
    expect(result).not.toContain('amber-300');
  });
});
