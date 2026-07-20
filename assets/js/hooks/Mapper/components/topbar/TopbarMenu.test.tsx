import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { useMapRootState } from '@/hooks/Mapper/mapRootProvider';
import { useMapCheckPermissions } from '@/hooks/Mapper/mapRootProvider/hooks/api';
import { OutCommand } from '@/hooks/Mapper/types';
import { TopbarMenu } from './TopbarMenu';

jest.mock('@/hooks/Mapper/mapRootProvider', () => ({
  useMapRootState: jest.fn(),
}));

jest.mock('@/hooks/Mapper/mapRootProvider/hooks/api', () => ({
  useMapCheckPermissions: jest.fn(),
}));

const actEnvironment = globalThis as typeof globalThis & {
  IS_REACT_ACT_ENVIRONMENT?: boolean;
};

const mockedUseMapRootState = useMapRootState as jest.MockedFunction<typeof useMapRootState>;
const mockedUseMapCheckPermissions = useMapCheckPermissions as jest.MockedFunction<typeof useMapCheckPermissions>;

let previousActEnvironment: boolean | undefined;
let container: HTMLDivElement;
let root: Root;
let consoleErrorSpy: jest.SpyInstance;

beforeAll(() => {
  previousActEnvironment = actEnvironment.IS_REACT_ACT_ENVIRONMENT;
  actEnvironment.IS_REACT_ACT_ENVIRONMENT = true;

  // jsdom cannot parse the @layer styles PrimeReact injects on Menu mount and
  // reports them as "css parsing" errors; they are irrelevant to these tests.
  const originalConsoleError = console.error.bind(console);
  consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
    const isCssParsingNoise = args.some(
      arg => typeof arg === 'object' && arg !== null && (arg as { type?: string }).type === 'css parsing',
    );
    if (!isCssParsingNoise) {
      originalConsoleError(...args);
    }
  });
});

afterAll(() => {
  consoleErrorSpy.mockRestore();

  if (previousActEnvironment === undefined) {
    delete actEnvironment.IS_REACT_ACT_ENVIRONMENT;
    return;
  }

  actEnvironment.IS_REACT_ACT_ENVIRONMENT = previousActEnvironment;
});

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.clearAllMocks();
});

const setMapperState = ({ canTrack = true, isShowKSpace = false } = {}) => {
  mockedUseMapCheckPermissions.mockReturnValue(canTrack);

  const outCommand = jest.fn().mockResolvedValue(undefined);
  const setInterfaceSettings = jest.fn();

  mockedUseMapRootState.mockReturnValue({
    outCommand,
    storedSettings: {
      interfaceSettings: { isShowKSpace, isShowMenu: false },
      setInterfaceSettings,
    },
  } as unknown as ReturnType<typeof useMapRootState>);

  return { outCommand, setInterfaceSettings };
};

const openMenu = () => {
  const toggle = container.querySelector<HTMLButtonElement>('button[aria-label="Menu"]');
  expect(toggle).not.toBeNull();
  act(() => toggle?.click());
};

const menuLabels = () => Array.from(document.querySelectorAll('.p-menuitem-text')).map(node => node.textContent);

const clickItem = (label: string) => {
  const item = Array.from(document.querySelectorAll<HTMLElement>('.p-menuitem-link')).find(node =>
    node.textContent?.includes(label),
  );
  expect(item).not.toBeNull();
  act(() => item?.click());
};

describe('TopbarMenu', () => {
  it('exposes every relocated RightBar action for privileged users', () => {
    setMapperState({ canTrack: true });
    act(() => root.render(<TopbarMenu />));

    openMenu();

    expect(menuLabels()).toEqual([
      'Tracking',
      'Character Activity',
      'On the map',
      'Wormholes Ref.',
      'Keyboard Shortcuts',
      'Settings',
      'Highlight Imperial Space',
      'Dock menu',
    ]);
  });

  it('hides the tracking-gated items without TRACK_CHARACTER permission', () => {
    setMapperState({ canTrack: false });
    act(() => root.render(<TopbarMenu />));

    openMenu();

    expect(menuLabels()).toEqual(['Keyboard Shortcuts', 'Settings', 'Highlight Imperial Space', 'Dock menu']);
  });

  it('routes the dialog items through the handlers owned by MapRootContent', () => {
    setMapperState({ canTrack: true });
    const onShowMapSettings = jest.fn();
    const onShowTrackingDialog = jest.fn();
    const onShowKeyboardShortcuts = jest.fn();
    act(() =>
      root.render(
        <TopbarMenu
          onShowMapSettings={onShowMapSettings}
          onShowTrackingDialog={onShowTrackingDialog}
          onShowKeyboardShortcuts={onShowKeyboardShortcuts}
        />,
      ),
    );

    openMenu();
    clickItem('Settings');
    expect(onShowMapSettings).toHaveBeenCalledTimes(1);

    openMenu();
    clickItem('Tracking');
    expect(onShowTrackingDialog).toHaveBeenCalledTimes(1);

    openMenu();
    clickItem('Keyboard Shortcuts');
    expect(onShowKeyboardShortcuts).toHaveBeenCalledTimes(1);
  });

  it('sends the character activity command through the outgoing bridge', () => {
    const { outCommand } = setMapperState({ canTrack: true });
    act(() => root.render(<TopbarMenu />));

    openMenu();
    clickItem('Character Activity');

    expect(outCommand).toHaveBeenCalledWith({ type: OutCommand.showActivity, data: {} });
  });

  it('closes the popup on Escape', () => {
    // The popup unmounts through a 100ms react-transition-group exit timeout,
    // so the timer must be advanced before asserting removal.
    jest.useFakeTimers();
    try {
      setMapperState({ canTrack: true });
      act(() => root.render(<TopbarMenu />));

      openMenu();
      expect(menuLabels()).not.toHaveLength(0);

      act(() => {
        document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true }));
      });
      act(() => jest.advanceTimersByTime(200));

      expect(menuLabels()).toHaveLength(0);
    } finally {
      jest.useRealTimers();
    }
  });

  it('toggles the Imperial Space and menu-dock interface settings', () => {
    const { setInterfaceSettings } = setMapperState({ canTrack: false, isShowKSpace: true });
    act(() => root.render(<TopbarMenu />));

    openMenu();
    expect(menuLabels()).toContain('Hide Imperial Space');

    clickItem('Hide Imperial Space');
    expect(setInterfaceSettings).toHaveBeenCalledTimes(1);
    expect(setInterfaceSettings.mock.calls[0][0]({ isShowKSpace: true, isShowMenu: false })).toEqual({
      isShowKSpace: false,
      isShowMenu: false,
    });

    openMenu();
    clickItem('Dock menu');
    expect(setInterfaceSettings).toHaveBeenCalledTimes(2);
    expect(setInterfaceSettings.mock.calls[1][0]({ isShowKSpace: true, isShowMenu: false })).toEqual({
      isShowKSpace: true,
      isShowMenu: true,
    });
  });
});
