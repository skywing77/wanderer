import { MigrationStructure } from '@/hooks/Mapper/mapRootProvider/types.ts';

export const to_6: MigrationStructure = {
  to: 6,
  up: prev => ({
    ...prev,
    map: {
      ...prev.map,
      dockRatio: prev.map?.dockRatio ?? 0.3,
    },
  }),
};
