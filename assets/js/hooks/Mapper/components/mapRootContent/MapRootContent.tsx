import Topbar from '@/hooks/Mapper/components/topbar/Topbar.tsx';
import { PrimeReactContext } from 'primereact/api';
import { MapInterface } from '@/hooks/Mapper/components/mapInterface/MapInterface.tsx';
import Layout from '@/hooks/Mapper/components/layout/Layout.tsx';
import { MapWrapper } from '@/hooks/Mapper/components/mapWrapper/MapWrapper.tsx';
import { useMapRootState } from '@/hooks/Mapper/mapRootProvider';
import { useCallback, useContext, useLayoutEffect, useRef, useState } from 'react';
import { OnTheMap, RightBar } from '@/hooks/Mapper/components/mapRootContent/components';
import { MapContextMenu } from '@/hooks/Mapper/components/mapRootContent/components/MapContextMenu/MapContextMenu.tsx';
import { useSkipContextMenu } from '@/hooks/Mapper/hooks/useSkipContextMenu';
import { MapSettings } from '@/hooks/Mapper/components/mapRootContent/components/MapSettings';
import { CharacterActivity } from '@/hooks/Mapper/components/mapRootContent/components/CharacterActivity';
import { WormholeSignaturesDialog } from '@/hooks/Mapper/components/mapRootContent/components/WormholeSignaturesDialog';
import { useCharacterActivityHandlers } from './hooks/useCharacterActivityHandlers';
import { TrackingDialog } from '@/hooks/Mapper/components/mapRootContent/components/TrackingDialog';
import { useMapEventListener } from '@/hooks/Mapper/events';
import { Commands } from '@/hooks/Mapper/types';
import { PingsInterface } from '@/hooks/Mapper/components/mapInterface/components';
import { OldSettingsDialog } from '@/hooks/Mapper/components/mapRootContent/components/OldSettingsDialog.tsx';
import { TopSearch } from '@/hooks/Mapper/components/mapRootContent/components/TopSearch';
import { TopbarMenu } from '@/hooks/Mapper/components/topbar/TopbarMenu.tsx';
import { AvailableThemes } from '@/hooks/Mapper/mapRootProvider/types.ts';

export const MapRootContent = () => {
  const {
    storedSettings: { interfaceSettings, isReady, hasOldSettings },
    data,
  } = useMapRootState();
  const { isShowMenu } = interfaceSettings;
  const { showCharacterActivity } = data;
  const { handleHideCharacterActivity } = useCharacterActivityHandlers();

  const themeClass = `${interfaceSettings.theme ?? 'default'}-theme`;
  const isPathfinderTheme = interfaceSettings.theme === AvailableThemes.pathfinder;
  const themeRootRef = useRef<HTMLDivElement>(null);
  const { setAppendTo } = useContext(PrimeReactContext);

  useLayoutEffect(() => {
    // Default keeps PrimeReact's document.body portal.
    if (!isPathfinderTheme) {
      setAppendTo?.(null);
      return;
    }

    // Pathfinder overlays must render inside a `.pathfinder-theme` element so the
    // scoped skin rules apply. The obvious target is `themeRootRef`, but that div
    // lives inside the Phoenix LiveView phx-hook subtree that hosts the whole
    // React app (assets/js/hooks/Mapper/index.tsx mounts createRoot on the hook
    // element). Portaling every overlay into that LiveView/ReactFlow-managed
    // subtree regressed Escape-to-close: PrimeReact registers its close-on-escape
    // handler on `document` (useGlobalOnEscapeKey), but a popup mounted deep in
    // that host does not deliver the Escape keydown to the document-level registry
    // the way the default document.body portal does. So we portal into a dedicated
    // body-level container that still carries the theme class — overlays get the
    // pathfinder skin *and* sit where PrimeReact expects them (jsdom/component
    // tests always passed because there is no LiveView/ReactFlow host there).
    const overlayRoot = document.createElement('div');
    overlayRoot.className = 'pathfinder-theme pathfinder-overlay-root';
    document.body.appendChild(overlayRoot);
    setAppendTo?.(overlayRoot);

    return () => {
      setAppendTo?.(null);
      overlayRoot.remove();
    };
  }, [isPathfinderTheme, setAppendTo]);

  const [showOnTheMap, setShowOnTheMap] = useState(false);
  const [showMapSettings, setShowMapSettings] = useState(false);
  const [showTrackingDialog, setShowTrackingDialog] = useState(false);
  const [showWormholeList, setShowWormholeList] = useState(false);

  // Keep one MapInterface element outside both menu-layout branches to avoid
  // accidentally creating a second live mapper.
  const mapInterface = isReady ? <MapInterface /> : null;

  const handleShowOnTheMap = useCallback(() => setShowOnTheMap(true), []);
  const handleShowMapSettings = useCallback(() => setShowMapSettings(true), []);
  const handleShowTrackingDialog = useCallback(() => setShowTrackingDialog(true), []);
  const handleShowWormholesReference = useCallback(() => setShowWormholeList(true), []);

  useMapEventListener(event => {
    if (event.name === Commands.showTracking) {
      setShowTrackingDialog(true);
      return true;
    }
  });

  useSkipContextMenu();

  return (
    <div ref={themeRootRef} className={themeClass}>
      <Layout map={<MapWrapper />}>
        {isPathfinderTheme ? (
          // Pathfinder chrome has no RightBar: every action lives in the header
          // (search + pings inline, everything else inside TopbarMenu).
          <div className="absolute top-0 left-14 w-[calc(100%-3.5rem)] h-[calc(100%-3.5rem)] pointer-events-none">
            <Topbar
              menu={
                <TopbarMenu
                  onShowOnTheMap={handleShowOnTheMap}
                  onShowMapSettings={handleShowMapSettings}
                  onShowTrackingDialog={handleShowTrackingDialog}
                  onShowWormholesReference={handleShowWormholesReference}
                />
              }
            >
              <div className="flex items-center">
                <TopSearch
                  customBtn={open => (
                    <button
                      className="btn bg-transparent text-gray-400 hover:text-white border-transparent hover:bg-transparent px-2 py-1 h-auto min-h-auto"
                      type="button"
                      aria-label="Search"
                      onClick={open}
                    >
                      <i className="pi pi-search"></i>
                    </button>
                  )}
                />
                <PingsInterface />
              </div>
            </Topbar>
            {mapInterface}
          </div>
        ) : !isShowMenu ? (
          <div className="absolute top-0 left-14 w-[calc(100%-3.5rem)] h-[calc(100%-3.5rem)] pointer-events-none">
            <div className="absolute top-0 left-0 w-[calc(100%-3.5rem)] h-full pointer-events-none">
              <Topbar />
              {mapInterface}
            </div>
            <div className="absolute top-0 right-0 w-14 h-[calc(100%+3.5rem)] pointer-events-auto">
              <RightBar
                onShowOnTheMap={handleShowOnTheMap}
                onShowMapSettings={handleShowMapSettings}
                onShowTrackingDialog={handleShowTrackingDialog}
                onShowWormholesReference={handleShowWormholesReference}
                additionalContent={<PingsInterface hasLeftOffset />}
              />
            </div>
          </div>
        ) : (
          <div className="absolute top-0 left-14 w-[calc(100%-3.5rem)] h-[calc(100%-3.5rem)] pointer-events-none">
            <Topbar>
              <div className="flex items-center ml-1">
                <TopSearch />
                <PingsInterface />
                <MapContextMenu
                  onShowOnTheMap={handleShowOnTheMap}
                  onShowMapSettings={handleShowMapSettings}
                  onShowTrackingDialog={handleShowTrackingDialog}
                  onShowWormholesReference={handleShowWormholesReference}
                />
              </div>
            </Topbar>
            {mapInterface}
          </div>
        )}
        <OnTheMap show={showOnTheMap} onHide={() => setShowOnTheMap(false)} />
        {showMapSettings && <MapSettings visible={showMapSettings} onHide={() => setShowMapSettings(false)} />}
        {showCharacterActivity && (
          <CharacterActivity visible={showCharacterActivity} onHide={handleHideCharacterActivity} />
        )}
        {showTrackingDialog && (
          <TrackingDialog visible={showTrackingDialog} onHide={() => setShowTrackingDialog(false)} />
        )}
        <WormholeSignaturesDialog visible={showWormholeList} onHide={() => setShowWormholeList(false)} />

        {hasOldSettings && <OldSettingsDialog />}
      </Layout>
    </div>
  );
};
