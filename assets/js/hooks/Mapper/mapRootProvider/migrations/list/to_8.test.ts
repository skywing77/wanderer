import { CONNECTION_MASS_WIDGET_ID, to_8 } from './to_8.ts';

// Deliberately does not import `WidgetsIds` from `mapInterface/constants.tsx`
// here - see the comment in to_8.ts for why that barrel breaks under Jest.

describe('to_8', () => {
  it('backfills the connectionMass widget into an existing windows list', () => {
    const prev = {
      widgets: {
        windows: [{ id: 'info', position: { x: 0, y: 0 }, size: { width: 1, height: 1 }, zIndex: 0 }],
        visible: ['info'],
      },
    };

    const result = to_8.up(prev);

    const ids = result.widgets.windows.map((w: { id: string }) => w.id);
    expect(ids).toContain(CONNECTION_MASS_WIDGET_ID);
    expect(ids).toContain('info');
  });

  it('does not add the widget to the visible list (stays hidden by default)', () => {
    const prev = {
      widgets: {
        windows: [{ id: 'info', position: { x: 0, y: 0 }, size: { width: 1, height: 1 }, zIndex: 0 }],
        visible: ['info'],
      },
    };

    const result = to_8.up(prev);

    expect(result.widgets.visible).toEqual(['info']);
  });

  it('is idempotent when the widget is already present', () => {
    const prev = {
      widgets: {
        windows: [
          { id: 'info', position: { x: 0, y: 0 }, size: { width: 1, height: 1 }, zIndex: 0 },
          { id: CONNECTION_MASS_WIDGET_ID, position: { x: 9, y: 9 }, size: { width: 9, height: 9 }, zIndex: 1 },
        ],
        visible: ['info'],
      },
    };

    const result = to_8.up(prev);

    expect(result.widgets.windows).toEqual(prev.widgets.windows);
  });

  it('handles a settings blob with no widgets entry at all', () => {
    const result = to_8.up({});

    const ids = result.widgets.windows.map((w: { id: string }) => w.id);
    expect(ids).toContain(CONNECTION_MASS_WIDGET_ID);
  });
});
