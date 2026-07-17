import { MigrationStructure } from '@/hooks/Mapper/mapRootProvider/types.ts';

/**
 * P6-1 adds a new `connectionMass` widget (`WidgetsIds.connectionMass` in
 * `mapInterface/constants.tsx`). Users who already have a persisted
 * `widgets.windows` list would never see it: `MapInterface` only renders ids
 * that already exist in that array (it does not fall back to DEFAULT_WIDGETS
 * for missing entries), so a brand-new widget id has to be backfilled here -
 * same reasoning as the dock fields added in to_6/to_7.
 *
 * This migration is intentionally self-contained (it does NOT import
 * anything from `mapInterface/constants.tsx`, unlike `mapRootProvider/
 * constants.ts`'s `getDefaultWidgetProps`): that module's barrel
 * (`mapInterface/widgets/index.ts`) transitively pulls in
 * `use-local-storage-state`, an ESM-only package `ts-jest`/Babel can't
 * transform, which breaks every test file that ends up loading this module
 * (verified while writing to_8.test.ts). The id string below must stay in
 * sync with `WidgetsIds.connectionMass`.
 *
 * `visible` is left untouched on purpose: the widget ships hidden by default
 * for existing layouts, exactly like it does for new ones
 * (STORED_VISIBLE_WIDGETS_DEFAULT does not include it either).
 */
export const CONNECTION_MASS_WIDGET_ID = 'connectionMass';

const CONNECTION_MASS_DEFAULT_WINDOW = {
  id: CONNECTION_MASS_WIDGET_ID,
  position: { x: 270, y: 530 },
  size: { width: 300, height: 320 },
  zIndex: 0,
};

export const to_8: MigrationStructure = {
  to: 8,
  up: prev => {
    const existingWindows = prev.widgets?.windows ?? [];
    const alreadyPresent = existingWindows.some((window: { id: string }) => window.id === CONNECTION_MASS_WIDGET_ID);

    if (alreadyPresent) {
      return prev;
    }

    return {
      ...prev,
      widgets: {
        ...prev.widgets,
        windows: [...existingWindows, CONNECTION_MASS_DEFAULT_WINDOW],
      },
    };
  },
};
