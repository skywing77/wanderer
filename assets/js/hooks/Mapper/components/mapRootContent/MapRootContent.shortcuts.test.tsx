import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { PrimeReactContext } from 'primereact/api';

import { useMapRootState } from '@/hooks/Mapper/mapRootProvider';
import { AvailableThemes } from '@/hooks/Mapper/mapRootProvider/types';
import { useMapShortcuts } from '@/hooks/Mapper/hooks/useMapShortcuts';
import { useToast } from '@/hooks/Mapper/ToastProvider.tsx';
import { MapRootContent } from './MapRootContent';

jest.mock('@/hooks/Mapper/mapRootProvider', () => ({
  useMapRootState: jest.fn(),
}));

jest.mock('@/hooks/Mapper/hooks/useMapShortcuts', () => ({
  MapShortcutAction: {
    search: 'search',
    addSystem: 'addSystem',
    deleteSystems: 'deleteSystems',
    toggleFullscreen: 'toggleFullscreen',
    previousMap: 'previousMap',
    nextMap: 'nextMap',
    showHelp: 'showHelp',
  },
  getAdjacentMapSlug: jest.fn(),
  toggleFullscreen: jest.fn(),
  useMapShortcuts: jest.fn(),
}));

jest.mock('@/hooks/Mapper/ToastProvider.tsx', () => ({
  useToast: jest.fn(),
}));

jest.mock('@/hooks/Mapper/components/layout/Layout.tsx', () => ({
  __esModule: true,
  default: ({ children }: { children: ReactNode }) => children,
}));

jest.mock('@/hooks/Mapper/components/topbar/Topbar.tsx', () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock('@/hooks/Mapper/components/mapWrapper/MapWrapper.tsx', () => {
  const { forwardRef } = jest.requireActual<typeof import('react')>('react');
  const MapWrapper = forwardRef(() => null);
  MapWrapper.displayName = 'MockMapWrapper';
  return { MapWrapper };
});

jest.mock('@/hooks/Mapper/components/map/Map.tsx', () => ({
  MAP_ROOT_ID: 'MAP_ROOT_ID',
}));

jest.mock('@/hooks/Mapper/components/mapInterface/MapInterface.tsx', () => ({
  MapInterface: () => null,
}));

jest.mock('@/hooks/Mapper/components/mapRootContent/components', () => ({
  OnTheMap: () => null,
  RightBar: () => null,
}));

jest.mock('@/hooks/Mapper/components/mapRootContent/components/MapContextMenu/MapContextMenu.tsx', () => ({
  MapContextMenu: () => null,
}));

jest.mock('@/hooks/Mapper/hooks/useSkipContextMenu', () => ({ useSkipContextMenu: jest.fn() }));
jest.mock('@/hooks/Mapper/components/mapRootContent/components/MapSettings', () => ({ MapSettings: () => null }));
jest.mock('@/hooks/Mapper/components/mapRootContent/components/CharacterActivity', () => ({
  CharacterActivity: () => null,
}));
jest.mock('@/hooks/Mapper/components/mapRootContent/components/WormholeSignaturesDialog', () => ({
  WormholeSignaturesDialog: () => null,
}));
jest.mock('./hooks/useCharacterActivityHandlers', () => ({
  useCharacterActivityHandlers: () => ({ handleHideCharacterActivity: jest.fn() }),
}));
jest.mock('@/hooks/Mapper/components/mapRootContent/components/TrackingDialog', () => ({
  TrackingDialog: () => null,
}));
jest.mock('@/hooks/Mapper/events', () => ({ useMapEventListener: jest.fn() }));
jest.mock('@/hooks/Mapper/components/mapInterface/components', () => ({ PingsInterface: () => null }));
jest.mock('@/hooks/Mapper/components/mapRootContent/components/OldSettingsDialog.tsx', () => ({
  OldSettingsDialog: () => null,
}));
jest.mock('@/hooks/Mapper/components/mapRootContent/components/TopSearch', () => ({ TopSearch: () => null }));
jest.mock('@/hooks/Mapper/components/topbar/TopbarMenu.tsx', () => ({ TopbarMenu: () => null }));
jest.mock('@/hooks/Mapper/components/mapRootContent/components/KeyboardShortcutsDialog', () => ({
  KeyboardShortcutsDialog: () => <div data-testid="keyboard-shortcuts" />,
}));

const actEnvironment = globalThis as typeof globalThis & {
  IS_REACT_ACT_ENVIRONMENT?: boolean;
};

const mockedUseMapRootState = useMapRootState as jest.MockedFunction<typeof useMapRootState>;
const mockedUseMapShortcuts = useMapShortcuts as jest.MockedFunction<typeof useMapShortcuts>;
const mockedUseToast = useToast as jest.MockedFunction<typeof useToast>;

let previousActEnvironment: boolean | undefined;
let container: HTMLDivElement;
let root: Root;
let theme = AvailableThemes.default;
let setPathfinderTheme: jest.Mock;

beforeAll(() => {
  previousActEnvironment = actEnvironment.IS_REACT_ACT_ENVIRONMENT;
  actEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
});

afterAll(() => {
  if (previousActEnvironment === undefined) {
    delete actEnvironment.IS_REACT_ACT_ENVIRONMENT;
  } else {
    actEnvironment.IS_REACT_ACT_ENVIRONMENT = previousActEnvironment;
  }
});

beforeEach(() => {
  theme = AvailableThemes.default;
  setPathfinderTheme = jest.fn();
  mockedUseToast.mockReturnValue({
    toastRef: { current: null },
    show: jest.fn(),
    setPathfinderTheme,
  });
  mockedUseMapRootState.mockImplementation(
    () =>
      ({
        storedSettings: {
          interfaceSettings: { theme, isShowMenu: false },
          isReady: false,
          hasOldSettings: false,
        },
        data: {
          availableMaps: [],
          map_slug: null,
          showCharacterActivity: false,
          systems: [],
          selectedSystems: [],
        },
        outCommand: jest.fn(),
      }) as unknown as ReturnType<typeof useMapRootState>,
  );

  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.clearAllMocks();
});

const renderContent = () => {
  act(() =>
    root.render(
      <PrimeReactContext.Provider value={{ setAppendTo: jest.fn() }}>
        <MapRootContent />
      </PrimeReactContext.Provider>,
    ),
  );
};

describe('MapRootContent Pathfinder shortcut boundary', () => {
  it('enables shortcuts and mounts the guide only for Pathfinder', () => {
    renderContent();
    expect(mockedUseMapShortcuts).toHaveBeenLastCalledWith(expect.objectContaining({ enabled: false }));
    expect(setPathfinderTheme).toHaveBeenLastCalledWith(false);
    expect(container.querySelector('[data-testid="keyboard-shortcuts"]')).toBeNull();

    theme = AvailableThemes.pathfinder;
    renderContent();
    expect(mockedUseMapShortcuts).toHaveBeenLastCalledWith(expect.objectContaining({ enabled: true }));
    expect(setPathfinderTheme).toHaveBeenLastCalledWith(true);
    expect(container.querySelector('[data-testid="keyboard-shortcuts"]')).not.toBeNull();

    theme = AvailableThemes.default;
    renderContent();
    expect(mockedUseMapShortcuts).toHaveBeenLastCalledWith(expect.objectContaining({ enabled: false }));
    expect(setPathfinderTheme).toHaveBeenLastCalledWith(false);
    expect(container.querySelector('[data-testid="keyboard-shortcuts"]')).toBeNull();
  });
});
