import { useCallback, useMemo } from 'react';
import { WindowManager } from '@/hooks/Mapper/components/ui-kit/WindowManager';
import { DEFAULT_WIDGETS } from '@/hooks/Mapper/components/mapInterface/constants.tsx';
import { useMapRootState } from '@/hooks/Mapper/mapRootProvider';
import { AvailableThemes, WindowsMode } from '@/hooks/Mapper/mapRootProvider/types.ts';
import { DockContainer } from './DockContainer.tsx';
import dockStyles from './DockContainer.module.scss';
import { DOCK_DRAG_TYPE, getOrderedDockItems, reorderDockItems, toggleCollapsedDockItem } from './dockLayout.ts';

const EMPTY_DOCK_IDS: string[] = [];

export const MapInterface = () => {
  const {
    windowsSettings,
    updateWidgetSettings,
    storedSettings: { interfaceSettings, mapSettings, mapSettingsUpdate },
  } = useMapRootState();

  const items = useMemo(() => {
    if (Object.keys(windowsSettings).length === 0) {
      return [];
    }

    return windowsSettings.windows
      .map(x => {
        const content = DEFAULT_WIDGETS.find(y => y.id === x.id)?.content;
        return {
          ...x,
          content: content!,
        };
      })
      .filter(x => windowsSettings.visible.some(j => x.id === j));
  }, [windowsSettings]);

  const isDocked =
    interfaceSettings.theme === AvailableThemes.pathfinder && interfaceSettings.windowsMode === WindowsMode.dock;
  const dockRatio = mapSettings.dockRatio ?? 0.3;
  const dockOrder = mapSettings.dockOrder ?? EMPTY_DOCK_IDS;
  const collapsedDockWidgets = mapSettings.collapsedDockWidgets ?? EMPTY_DOCK_IDS;
  const dockItems = useMemo(() => {
    const byId = new Map(items.map(item => [item.id.toString(), item]));
    return getOrderedDockItems(
      items.map(item => item.id.toString()),
      dockOrder,
    ).map(id => byId.get(id)!);
  }, [dockOrder, items]);

  const updateDockLayout = useCallback(
    (patch: Pick<typeof mapSettings, 'dockOrder' | 'collapsedDockWidgets'>) => {
      mapSettingsUpdate({ ...mapSettings, ...patch });
    },
    [mapSettings, mapSettingsUpdate],
  );

  const handleDrop = useCallback(
    (sourceId: string, targetId: string) => {
      const dockIds = dockItems.map(item => item.id.toString());
      if (!dockIds.includes(sourceId) || !dockIds.includes(targetId) || sourceId === targetId) return;

      updateDockLayout({
        dockOrder: reorderDockItems(dockIds, sourceId, targetId),
        collapsedDockWidgets,
      });
    },
    [collapsedDockWidgets, dockItems, updateDockLayout],
  );

  const toggleDockPanel = useCallback(
    (id: string) => {
      updateDockLayout({
        dockOrder,
        collapsedDockWidgets: toggleCollapsedDockItem(collapsedDockWidgets, id),
      });
    },
    [collapsedDockWidgets, dockOrder, updateDockLayout],
  );

  if (isDocked) {
    return (
      <DockContainer ratio={dockRatio} onRatioChange={dockRatio => mapSettingsUpdate({ ...mapSettings, dockRatio })}>
        {dockItems.map(item => {
          const id = item.id.toString();
          const collapsed = collapsedDockWidgets.includes(id);

          return (
            <div
              key={item.id}
              className={`${dockStyles.panel} ${collapsed ? dockStyles.panelCollapsed : ''}`}
              onDragOver={event => {
                if (event.dataTransfer.types.includes(DOCK_DRAG_TYPE)) event.preventDefault();
              }}
              onDrop={event => handleDrop(event.dataTransfer.getData(DOCK_DRAG_TYPE), id)}
            >
              <div
                className={dockStyles.controlStrip}
                draggable
                onDragStart={event => {
                  event.dataTransfer.effectAllowed = 'move';
                  event.dataTransfer.setData(DOCK_DRAG_TYPE, id);
                }}
              >
                <button
                  type="button"
                  className={dockStyles.collapseButton}
                  draggable={false}
                  aria-label={`${collapsed ? 'Expand' : 'Collapse'} ${id} panel`}
                  onClick={() => toggleDockPanel(id)}
                >
                  {collapsed ? '+' : '-'}
                </button>
              </div>
              <div className={dockStyles.panelBody}>{item.content(item)}</div>
            </div>
          );
        })}
      </DockContainer>
    );
  }

  return (
    <WindowManager
      windows={items}
      viewPort={windowsSettings.viewPort}
      dragSelector=".react-grid-dragHandleExample"
      onChange={updateWidgetSettings}
    />
  );
};
