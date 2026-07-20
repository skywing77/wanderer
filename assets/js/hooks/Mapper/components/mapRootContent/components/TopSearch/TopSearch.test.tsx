import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { useMapRootState } from '@/hooks/Mapper/mapRootProvider';
import { TopSearch } from './TopSearch';

jest.mock('@/hooks/Mapper/mapRootProvider', () => ({
  useMapRootState: jest.fn(),
}));

jest.mock('@/hooks/Mapper/components/ui-kit', () => ({
  SystemViewStandalone: () => null,
  TooltipPosition: { top: 'top' },
  WdImageSize: { large: 'large' },
  WdImgButton: () => null,
  WdTooltipWrapper: () => null,
  WHClassView: () => null,
  WHEffectView: () => null,
}));

jest.mock('@/hooks/Mapper/components/map/components/LocalCounter', () => ({
  LocalCounter: () => null,
}));

const actEnvironment = globalThis as typeof globalThis & {
  IS_REACT_ACT_ENVIRONMENT?: boolean;
};

const mockedUseMapRootState = useMapRootState as jest.MockedFunction<typeof useMapRootState>;

let previousActEnvironment: boolean | undefined;
let container: HTMLDivElement;
let root: Root;
let consoleErrorSpy: jest.SpyInstance;

beforeAll(() => {
  previousActEnvironment = actEnvironment.IS_REACT_ACT_ENVIRONMENT;
  actEnvironment.IS_REACT_ACT_ENVIRONMENT = true;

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
  } else {
    actEnvironment.IS_REACT_ACT_ENVIRONMENT = previousActEnvironment;
  }
});

beforeEach(() => {
  mockedUseMapRootState.mockReturnValue({
    data: {
      systems: [],
      wormholesData: {},
      characters: [],
      userCharacters: [],
      hubs: [],
    },
  } as unknown as ReturnType<typeof useMapRootState>);

  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.clearAllMocks();
});

describe('TopSearch controlled visibility', () => {
  const renderSearch = (visible: boolean, focusRequestKey: number, onVisibleChange = jest.fn()) => {
    act(() =>
      root.render(
        <TopSearch
          visible={visible}
          focusRequestKey={focusRequestKey}
          onVisibleChange={onVisibleChange}
          customBtn={open => (
            <button type="button" aria-label="Open search" onClick={open}>
              Search
            </button>
          )}
        />,
      ),
    );
  };

  it('routes the custom button through the controlled visibility callback', () => {
    const onVisibleChange = jest.fn();
    renderSearch(false, 0, onVisibleChange);

    act(() => container.querySelector<HTMLButtonElement>('button[aria-label="Open search"]')?.click());
    expect(onVisibleChange).toHaveBeenCalledWith(true);
  });

  it('focuses the input for every visible shortcut request', () => {
    renderSearch(true, 1);
    const input = document.querySelector<HTMLInputElement>('input[placeholder="Type To Search"]');
    expect(input).not.toBeNull();

    const outside = document.createElement('button');
    document.body.appendChild(outside);
    outside.focus();
    expect(document.activeElement).toBe(outside);

    renderSearch(true, 2);
    expect(document.activeElement).toBe(input);
    outside.remove();
  });
});
