export const DOCK_DRAG_TYPE = 'application/x-wanderer-dock-panel';

export const getOrderedDockItems = (itemIds: string[], storedOrder: string[]) => {
  const knownIds = new Set(itemIds);
  const ordered = storedOrder.filter((id, index) => knownIds.has(id) && storedOrder.indexOf(id) === index);
  return [...ordered, ...itemIds.filter(id => !ordered.includes(id))];
};

export const reorderDockItems = (items: string[], sourceId: string, targetId: string) => {
  if (!items.includes(sourceId) || !items.includes(targetId) || sourceId === targetId) return items;
  const next = items.filter(id => id !== sourceId);
  next.splice(next.indexOf(targetId), 0, sourceId);
  return next;
};

export const toggleCollapsedDockItem = (collapsedItems: string[], id: string) =>
  collapsedItems.includes(id) ? collapsedItems.filter(item => item !== id) : [...collapsedItems, id];
