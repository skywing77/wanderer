import { MigrationStructure } from '@/hooks/Mapper/mapRootProvider/types.ts';

export const to_7: MigrationStructure = {
  to: 7,
  up: prev => ({
    ...prev,
    map: {
      ...prev.map,
      dockOrder: prev.map?.dockOrder ?? [],
      collapsedDockWidgets: prev.map?.collapsedDockWidgets ?? [],
    },
  }),
};
