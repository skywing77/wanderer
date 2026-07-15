import React, { RefObject, useMemo } from 'react';
import { ContextMenu } from 'primereact/contextmenu';
import { PrimeIcons } from 'primereact/api';
import { MenuItem } from 'primereact/menuitem';
import { PasteSystemsAndConnections } from '@/hooks/Mapper/components/map/components';
import { useMapState } from '@/hooks/Mapper/components/map/MapProvider.tsx';
import { checkPermissions } from '@/hooks/Mapper/components/map/helpers';
import { MenuItemWithInfo, WdMenuItem } from '@/hooks/Mapper/components/ui-kit';
import { useMapRootState } from '@/hooks/Mapper/mapRootProvider';
import { AvailableThemes } from '@/hooks/Mapper/mapRootProvider/types.ts';
import clsx from 'clsx';

export interface ContextMenuRootProps {
  contextMenuRef: RefObject<ContextMenu>;
  pasteSystemsAndConnections: PasteSystemsAndConnections | undefined;
  onAddSystem(): void;
  onPasteSystemsAnsConnections(): void;
  onSelectAll?(): void;
  onDeselectAll?(): void;
}

export const ContextMenuRoot: React.FC<ContextMenuRootProps> = ({
  contextMenuRef,
  onAddSystem,
  onPasteSystemsAnsConnections,
  pasteSystemsAndConnections,
  onSelectAll,
  onDeselectAll,
}) => {
  const {
    data: { options, userPermissions },
  } = useMapState();
  const {
    storedSettings: { interfaceSettings },
  } = useMapRootState();
  const isPathfinderTheme = interfaceSettings.theme === AvailableThemes.pathfinder;

  const items: MenuItem[] = useMemo(() => {
    const allowPaste = checkPermissions(userPermissions, options.allowed_paste_for);

    return [
      {
        label: 'Add System',
        icon: PrimeIcons.PLUS,
        command: onAddSystem,
      },
      ...(pasteSystemsAndConnections != null
        ? [
            {
              icon: 'pi pi-clipboard',
              disabled: !allowPaste,
              command: onPasteSystemsAnsConnections,
              template: () => {
                if (allowPaste) {
                  return (
                    <WdMenuItem icon="pi pi-clipboard">
                      Paste
                    </WdMenuItem>
                  );
                }

                return (
                  <MenuItemWithInfo
                    infoTitle="Action is blocked because you don’t have permission to Paste."
                    infoClass={clsx(PrimeIcons.QUESTION_CIRCLE, 'text-stone-500 mr-[12px]')}
                    tooltipWrapperClassName="flex"
                  >
                    <WdMenuItem disabled icon="pi pi-clipboard">
                      Paste
                    </WdMenuItem>
                  </MenuItemWithInfo>
                );
              },
            },
          ]
        : []),
      // Pathfinder-style pane menu adds client-side selection helpers (mirrors the
      // original "select all" map-menu item, plus a deselect counterpart).
      ...(isPathfinderTheme
        ? [
            { separator: true },
            {
              label: 'Select All',
              icon: 'pi pi-check-square',
              command: () => onSelectAll?.(),
            },
            {
              label: 'Deselect',
              icon: PrimeIcons.BAN,
              command: () => onDeselectAll?.(),
            },
          ]
        : []),
    ];
  }, [
    userPermissions,
    options,
    onAddSystem,
    pasteSystemsAndConnections,
    onPasteSystemsAnsConnections,
    isPathfinderTheme,
    onSelectAll,
    onDeselectAll,
  ]);

  return (
    <>
      <ContextMenu model={items} ref={contextMenuRef} breakpoint="767px" />
    </>
  );
};
