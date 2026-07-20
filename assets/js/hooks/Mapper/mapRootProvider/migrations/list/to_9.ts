import { MigrationStructure } from '@/hooks/Mapper/mapRootProvider/types.ts';

const THERA_WINDOW = {
  id: 'thera',
  position: { x: 270, y: 220 },
  size: { width: 370, height: 260 },
  zIndex: 0,
};

export const to_9: MigrationStructure = {
  to: 9,
  up: prev => {
    const windows = prev.widgets?.windows ?? [];

    if (windows.some((window: { id: string }) => window.id === THERA_WINDOW.id)) {
      return prev;
    }

    return {
      ...prev,
      widgets: {
        ...prev.widgets,
        windows: [...windows, THERA_WINDOW],
      },
    };
  },
};
