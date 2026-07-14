import { MigrationStructure, WindowsMode } from '@/hooks/Mapper/mapRootProvider/types.ts';

export const to_5: MigrationStructure = {
  to: 5,
  up: prev => ({
    ...prev,
    interface: {
      ...prev.interface,
      windowsMode: prev.interface?.windowsMode ?? WindowsMode.dock,
    },
  }),
};
