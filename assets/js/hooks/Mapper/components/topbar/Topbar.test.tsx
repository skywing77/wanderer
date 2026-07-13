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
