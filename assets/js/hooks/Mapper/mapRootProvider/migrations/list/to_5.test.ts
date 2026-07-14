import { to_5 } from './to_5.ts';

describe('to_5', () => {
  it('adds dock mode for settings created before the dock preference existed', () => {
    const result = to_5.up({
      version: 4,
      migratedFromOld: true,
      interface: { theme: 'pathfinder' },
    });

    expect(result).toMatchObject({
      interface: {
        theme: 'pathfinder',
        windowsMode: 'dock',
      },
    });
  });

  it('preserves an explicitly selected window mode', () => {
    const result = to_5.up({
      version: 4,
      migratedFromOld: true,
      interface: { theme: 'pathfinder', windowsMode: 'floating' },
    });

    expect(result.interface.windowsMode).toBe('floating');
  });
});
