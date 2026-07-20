import { Menu } from 'primereact/menu';
import { MenuItem } from 'primereact/menuitem';
import { useCallback, useMemo, useRef } from 'react';
import { useMapRootState } from '@/hooks/Mapper/mapRootProvider';
import { useMapCheckPermissions } from '@/hooks/Mapper/mapRootProvider/hooks/api';
import { UserPermission } from '@/hooks/Mapper/types/permissions.ts';
import { OutCommand } from '@/hooks/Mapper/types';
import classes from './Topbar.module.scss';

export interface TopbarMenuProps {
  onShowOnTheMap?: () => void;
  onShowMapSettings?: () => void;
  onShowTrackingDialog?: () => void;
  onShowWormholesReference?: () => void;
  onShowKeyboardShortcuts?: () => void;
}

// Pathfinder-theme header menu. Hosts every action that lives in RightBar or
// MapContextMenu for the Default theme; the dialog handlers stay in
// MapRootContent and arrive through props.
export const TopbarMenu = ({
  onShowOnTheMap,
  onShowMapSettings,
  onShowTrackingDialog,
  onShowWormholesReference,
  onShowKeyboardShortcuts,
}: TopbarMenuProps) => {
  const {
    outCommand,
    storedSettings: { interfaceSettings, setInterfaceSettings },
  } = useMapRootState();

  const canTrackCharacters = useMapCheckPermissions([UserPermission.TRACK_CHARACTER]);

  const menuRef = useRef<Menu>(null);

  const handleShowActivity = useCallback(() => {
    outCommand({
      type: OutCommand.showActivity,
      data: {},
    });
  }, [outCommand]);

  const items = useMemo(() => {
    return (
      [
        {
          label: 'Tracking',
          icon: 'pi pi-user-plus',
          command: onShowTrackingDialog,
          visible: canTrackCharacters,
        },
        {
          label: 'Character Activity',
          icon: 'pi pi-chart-bar',
          command: handleShowActivity,
          visible: canTrackCharacters,
        },
        {
          label: 'On the map',
          icon: 'pi pi-hashtag',
          command: onShowOnTheMap,
          visible: canTrackCharacters,
        },
        {
          label: 'Wormholes Ref.',
          icon: 'pi pi-bullseye',
          command: onShowWormholesReference,
          visible: canTrackCharacters,
        },
        { separator: true, visible: true },
        {
          label: 'Keyboard Shortcuts',
          icon: 'pi pi-question-circle',
          command: onShowKeyboardShortcuts,
          visible: true,
        },
        {
          label: 'Settings',
          icon: 'pi pi-cog',
          command: onShowMapSettings,
          visible: true,
        },
        {
          label: interfaceSettings.isShowKSpace ? 'Hide Imperial Space' : 'Highlight Imperial Space',
          icon: interfaceSettings.isShowKSpace ? 'hero-cloud-solid' : 'hero-cloud',
          command: () =>
            setInterfaceSettings(x => ({
              ...x,
              isShowKSpace: !x.isShowKSpace,
            })),
          visible: true,
        },
        {
          label: 'Dock menu',
          icon: 'pi pi-window-maximize',
          command: () =>
            setInterfaceSettings(x => ({
              ...x,
              isShowMenu: !x.isShowMenu,
            })),
          visible: true,
        },
      ] as MenuItem[]
    ).filter(item => item.visible);
  }, [
    canTrackCharacters,
    handleShowActivity,
    interfaceSettings.isShowKSpace,
    onShowMapSettings,
    onShowOnTheMap,
    onShowKeyboardShortcuts,
    onShowTrackingDialog,
    onShowWormholesReference,
    setInterfaceSettings,
  ]);

  return (
    <>
      <button
        type="button"
        className={classes.MenuToggle}
        aria-label="Menu"
        aria-haspopup="menu"
        onClick={event => menuRef.current?.toggle(event)}
      >
        <i className="pi pi-bars" />
      </button>
      {/* closeOnEscape is the PrimeReact default; kept explicit as a documented contract. */}
      <Menu model={items} popup ref={menuRef} popupAlignment="right" closeOnEscape />
    </>
  );
};
