import { getOrderedDockItems, reorderDockItems, toggleCollapsedDockItem } from './dockLayout.ts';

describe('dock layout helpers', () => {
  it('reorders a panel while preserving all panel ids', () => {
    expect(reorderDockItems(['info', 'local', 'routes'], 'routes', 'info')).toEqual(['routes', 'info', 'local']);
  });

  it('appends new ids and ignores unknown stored ids', () => {
    expect(getOrderedDockItems(['info', 'local', 'routes'], ['local', 'removed'])).toEqual(['local', 'info', 'routes']);
  });

  it('does not reorder an unknown source', () => {
    expect(reorderDockItems(['info', 'local'], 'unknown', 'local')).toEqual(['info', 'local']);
  });

  it('does not reorder an unknown target', () => {
    expect(reorderDockItems(['info', 'local'], 'info', 'unknown')).toEqual(['info', 'local']);
  });

  it('toggles a panel collapse state', () => {
    expect(toggleCollapsedDockItem(['local'], 'info')).toEqual(['local', 'info']);
    expect(toggleCollapsedDockItem(['local'], 'local')).toEqual([]);
  });
});
