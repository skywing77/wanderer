import { useMemo } from 'react';
import { WindowManager } from '@/hooks/Mapper/components/ui-kit/WindowManager';
import { DEFAULT_WIDGETS } from '@/hooks/Mapper/components/mapInterface/constants.tsx';
import { useMapRootState } from '@/hooks/Mapper/mapRootProvider';
import { AvailableThemes, WindowsMode } from '@/hooks/Mapper/mapRootProvider/types.ts';
import { DockContainer } from './DockContainer.tsx';
import dockStyles from './DockContainer.module.scss';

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

  if (isDocked) {
    return (
      <DockContainer
        ratio={mapSettings.dockRatio ?? 0.3}
        onRatioChange={dockRatio => mapSettingsUpdate({ ...mapSettings, dockRatio })}
      >
        {items.map(item => (
          <div key={item.id} className={dockStyles.panel}>
            {item.content(item)}
          </div>
        ))}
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
