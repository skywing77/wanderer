import { to_9 } from './to_9.ts';

describe('to_9', () => {
  it('appends the Thera window without changing existing visibility', () => {
    const prev = {
      widgets: {
        windows: [{ id: 'connectionMass', position: { x: 10, y: 10 }, size: { width: 250, height: 200 }, zIndex: 0 }],
        visible: ['connectionMass'],
      },
    };

    const next = to_9.up(prev);

    expect(next.widgets.windows.map((window: { id: string }) => window.id)).toEqual(['connectionMass', 'thera']);
    expect(next.widgets.visible).toEqual(['connectionMass']);
  });

  it('loads a version 8 local storage blob without crashing', () => {
    const storedSettings = {
      version: 8,
      widgets: {
        windows: [{ id: 'connectionMass', position: { x: 10, y: 10 }, size: { width: 250, height: 200 }, zIndex: 0 }],
        visible: ['info'],
      },
    };

    const result = to_9.up(storedSettings);

    expect(result).toMatchObject({ widgets: { visible: ['info'] } });
    expect(result.widgets.windows.map((window: { id: string }) => window.id)).toEqual(['connectionMass', 'thera']);
  });
});
