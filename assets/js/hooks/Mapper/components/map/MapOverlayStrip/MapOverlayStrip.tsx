import clsx from 'clsx';
import useLocalStorageState from 'use-local-storage-state';
import { useMapRootState } from '@/hooks/Mapper/mapRootProvider';
import { InterfaceStoredSettings } from '@/hooks/Mapper/mapRootProvider/types.ts';
import { useMapState } from '@/hooks/Mapper/components/map/MapProvider.tsx';
import classes from './MapOverlayStrip.module.scss';

// Persist only the collapse flag; the toggle states live in interfaceSettings.
const COLLAPSE_STORAGE_KEY = 'pf:map-overlay-strip:collapsed';

// Boolean interfaceSettings that change the map canvas itself. These are the
// wanderer equivalents of pathfinder's overlay.js toggle options (see
// docs/ui-port/notes/P5-6-overlay-notes.md for the full include/exclude table).
type ToggleKey = Extract<
  keyof InterfaceStoredSettings,
  'isShowKSpace' | 'isThickConnections' | 'isShowUnsplashedSignatures'
>;

interface ToggleItem {
  key: ToggleKey;
  icon: string;
  title: string;
}

const TOGGLE_ITEMS: ToggleItem[] = [
  { key: 'isShowKSpace', icon: 'pi pi-cloud', title: 'Highlight Low/High-security systems' },
  { key: 'isThickConnections', icon: 'pi pi-share-alt', title: 'Thicker connections' },
  { key: 'isShowUnsplashedSignatures', icon: 'pi pi-eye', title: 'Show unsplashed signatures' },
];

export const MapOverlayStrip = () => {
  const {
    storedSettings: { interfaceSettings, setInterfaceSettings },
  } = useMapRootState();

  // EOL hover is a hover-reveal action (pathfinder connectionEol). The flag lives
  // in MapProvider so SolarSystemEdge can render elapsed-time badges (P5-7).
  const { update, data: mapData } = useMapState();
  const eolHover = mapData.eolHoverActive;

  const [collapsed, setCollapsed] = useLocalStorageState<boolean>(COLLAPSE_STORAGE_KEY, {
    defaultValue: false,
  });

  const toggleSetting = (key: ToggleKey) => setInterfaceSettings(x => ({ ...x, [key]: !x[key] }));

  return (
    <div className={clsx(classes.OverlayStrip, 'pointer-events-none')}>
      <div className={clsx(classes.StripRow, 'pointer-events-auto')}>
        {!collapsed && (
          <>
            <button
              type="button"
              className={clsx(classes.IconBtn, { [classes.Active]: eolHover })}
              aria-label="EOL elapsed time"
              title="EOL — hover to reveal elapsed time"
              onMouseEnter={() => update({ eolHoverActive: true })}
              onMouseLeave={() => update({ eolHoverActive: false })}
            >
              <i className="pi pi-hourglass" />
            </button>

            {TOGGLE_ITEMS.map(item => {
              const active = interfaceSettings[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  className={clsx(classes.IconBtn, { [classes.Active]: active })}
                  aria-label={item.title}
                  aria-pressed={active}
                  title={item.title}
                  onClick={() => toggleSetting(item.key)}
                >
                  <i className={item.icon} />
                </button>
              );
            })}
          </>
        )}

        <button
          type="button"
          className={classes.CaretBtn}
          aria-label={collapsed ? 'Expand map overlays' : 'Collapse map overlays'}
          aria-expanded={!collapsed}
          title={collapsed ? 'Expand map overlays' : 'Collapse map overlays'}
          onClick={() => setCollapsed(v => !v)}
        >
          <i className={collapsed ? 'pi pi-chevron-down' : 'pi pi-chevron-up'} />
        </button>
      </div>
    </div>
  );
};
