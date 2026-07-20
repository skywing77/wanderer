import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { useMapRootState } from '@/hooks/Mapper/mapRootProvider';
import { AvailableThemes } from '@/hooks/Mapper/mapRootProvider/types.ts';
import { OutCommand } from '@/hooks/Mapper/types';
import Topbar from './Topbar';

jest.mock('@/hooks/Mapper/mapRootProvider', () => ({
  useMapRootState: jest.fn(),
}));

jest.mock('../characters/Characters', () => ({
  Characters: () => null,
}));

// TqStatus polls the server through outCommand on mount; it has its own test
// file (TqStatus.test.tsx) and would skew this file's outCommand call counts.
jest.mock('./TqStatus', () => ({
  TqStatus: () => null,
}));

const maps = [
  { name: 'Source Map', slug: 'source-map', scopes: ['wormholes' as const] },
  { name: 'Target Map', slug: 'target-map', scopes: ['hi' as const, 'low' as const] },
];

const actEnvironment = globalThis as typeof globalThis & {
  IS_REACT_ACT_ENVIRONMENT?: boolean;
};

const mockedUseMapRootState = useMapRootState as jest.MockedFunction<typeof useMapRootState>;

let previousActEnvironment: boolean | undefined;
let container: HTMLDivElement;
let root: Root;

beforeAll(() => {
  previousActEnvironment = actEnvironment.IS_REACT_ACT_ENVIRONMENT;
  actEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
});

afterAll(() => {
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

const setMapperState = (theme: AvailableThemes, outCommand = jest.fn().mockResolvedValue(undefined)) => {
  mockedUseMapRootState.mockReturnValue({
    data: {
      characters: [],
      userCharacters: [],
      map_slug: 'source-map',
      availableMaps: maps,
    },
    outCommand,
    storedSettings: { interfaceSettings: { theme } },
  } as unknown as ReturnType<typeof useMapRootState>);

  return outCommand;
};

describe('Topbar map tabs', () => {
  it('sends the selected map slug through the outgoing command bridge', () => {
    const outCommand = setMapperState(AvailableThemes.pathfinder);
    act(() => root.render(<Topbar />));

    const target = Array.from(container.querySelectorAll('button')).find(button =>
      button.textContent?.includes('Target Map'),
    );

    expect(target).not.toBeNull();
    act(() => target?.click());

    expect(outCommand).toHaveBeenCalledTimes(1);
    expect(outCommand).toHaveBeenCalledWith({
      type: OutCommand.changeMap,
      data: { map_slug: 'target-map' },
    });
  });

  it('preserves the Default topbar and hides Pathfinder map tabs', () => {
    setMapperState(AvailableThemes.default);
    act(() => root.render(<Topbar />));

    expect(container.querySelector('nav[aria-label="Maps"]')).toBeNull();
    expect(container.querySelector('nav')).not.toBeNull();
    expect(container.querySelector('header')).toBeNull();
  });
});

describe('Topbar Pathfinder two-row layout', () => {
  it('renders a header row above a separate map-tabs row', () => {
    setMapperState(AvailableThemes.pathfinder);
    act(() => root.render(<Topbar />));

    const header = container.querySelector('header');
    const headerRow = container.querySelector('.HeaderRow');
    const mapTabsNav = container.querySelector('nav[aria-label="Maps"]');

    expect(header).not.toBeNull();
    expect(headerRow).not.toBeNull();
    expect(mapTabsNav).not.toBeNull();
    // The map-tabs row must be a sibling of (not nested inside) the header row.
    expect(headerRow?.contains(mapTabsNav)).toBe(false);
  });

  it('keeps the left of the header row clear for the LiveView top controls', () => {
    setMapperState(AvailableThemes.pathfinder);
    act(() => root.render(<Topbar />));

    const headerRow = container.querySelector('.HeaderRow');
    const spacer = container.querySelector('.HeaderSpacer');

    // The LiveView map picker overlays this area from outside the theme root;
    // the React header must not render content (like the old brand block)
    // underneath it.
    expect(spacer).not.toBeNull();
    expect(headerRow?.firstElementChild).toBe(spacer);
    expect(spacer?.textContent).toBe('');
  });

  it('keeps the existing header actions (children) reachable next to the character strip', () => {
    setMapperState(AvailableThemes.pathfinder);
    act(() =>
      root.render(
        <Topbar>
          <div data-testid="legacy-header-actions">search/pings/menu</div>
        </Topbar>,
      ),
    );

    const headerActions = container.querySelector('.HeaderActions');
    const legacyActions = container.querySelector('[data-testid="legacy-header-actions"]');

    expect(headerActions).not.toBeNull();
    expect(legacyActions).not.toBeNull();
    expect(headerActions?.contains(legacyActions)).toBe(true);
  });

  it('renders the header menu slot at the end of the header actions', () => {
    setMapperState(AvailableThemes.pathfinder);
    act(() => root.render(<Topbar menu={<button type="button" data-testid="header-menu" aria-label="Menu" />} />));

    const headerActions = container.querySelector('.HeaderActions');
    const menuToggle = container.querySelector('[data-testid="header-menu"]');

    expect(menuToggle).not.toBeNull();
    expect(headerActions?.contains(menuToggle)).toBe(true);
    expect(headerActions?.lastElementChild).toBe(menuToggle);
  });

  it('ignores the menu slot in the Default layout', () => {
    setMapperState(AvailableThemes.default);
    act(() => root.render(<Topbar menu={<button type="button" data-testid="header-menu" aria-label="Menu" />} />));

    expect(container.querySelector('[data-testid="header-menu"]')).toBeNull();
  });
});
