import { to_7 } from './to_7.ts';

describe('to_7', () => {
  it('adds an empty dock layout to prior map settings', () => {
    expect(to_7.up({ map: { dockRatio: 0.3 } }).map).toEqual({
      dockRatio: 0.3,
      dockOrder: [],
      collapsedDockWidgets: [],
    });
  });

  it('preserves an existing dock layout', () => {
    const map = { dockOrder: ['info'], collapsedDockWidgets: ['local'] };
    expect(to_7.up({ map }).map).toEqual(map);
  });
});
