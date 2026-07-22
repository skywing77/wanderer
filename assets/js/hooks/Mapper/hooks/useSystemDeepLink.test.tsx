import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { emitMapEvent } from '@/hooks/Mapper/events';
import { useMapRootState } from '@/hooks/Mapper/mapRootProvider';
import { OutCommand } from '@/hooks/Mapper/types';
import { systemQueryFromUrl, useSystemDeepLink } from './useSystemDeepLink';

jest.mock('@/hooks/Mapper/events', () => ({ emitMapEvent: jest.fn() }));
jest.mock('@/hooks/Mapper/mapRootProvider', () => ({ useMapRootState: jest.fn() }));

const mockedEmitMapEvent = emitMapEvent as jest.MockedFunction<typeof emitMapEvent>;
const mockedUseMapRootState = useMapRootState as jest.MockedFunction<typeof useMapRootState>;

const actEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean };
let previousActEnvironment: boolean | undefined;
let container: HTMLDivElement;
let root: Root;
let outCommand: jest.Mock;
let state: { systems: { id: string }[]; selectedSystems: string[] };

const Harness = ({ enabled }: { enabled: boolean }) => {
  useSystemDeepLink({ enabled });
  return null;
};

const render = (enabled = true) => {
  mockedUseMapRootState.mockReturnValue({
    data: state,
    outCommand,
  } as unknown as ReturnType<typeof useMapRootState>);
  act(() => root.render(<Harness enabled={enabled} />));
};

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
  window.history.replaceState({}, '', '/map');
  state = { systems: [{ id: '1' }, { id: '2' }], selectedSystems: [] };
  outCommand = jest.fn().mockResolvedValue({ success: true });
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.clearAllMocks();
});

describe('systemQueryFromUrl', () => {
  it.each([
    ['/map?system=1', '1'],
    ['/map', null],
    ['/map?system=0', undefined],
    ['/map?system=01', undefined],
    ['/map?system=1&system=2', undefined],
  ])('accepts only one positive decimal system ID: %s', (href, expected) => {
    expect(systemQueryFromUrl(href)).toBe(expected);
  });
});

describe('useSystemDeepLink', () => {
  it('does nothing while Pathfinder deep links are disabled', () => {
    window.history.replaceState({}, '', '/map?system=1');
    state = { ...state, selectedSystems: ['2'] };
    render(false);

    expect(mockedEmitMapEvent).not.toHaveBeenCalled();
    expect(outCommand).not.toHaveBeenCalled();
  });

  it('restores a valid initial query without sending it back to LiveView', () => {
    window.history.replaceState({}, '', '/map?system=1');
    render();

    expect(mockedEmitMapEvent).toHaveBeenCalledWith({
      name: 'select_systems',
      data: { systems: ['1'], delay: 200 },
    });
    expect(outCommand).not.toHaveBeenCalled();

    state = { ...state, selectedSystems: ['1'] };
    render();
    expect(outCommand).not.toHaveBeenCalled();
  });

  it('syncs a new valid single selection, but not a multi-selection or same URL', () => {
    render();
    state = { ...state, selectedSystems: ['2'] };
    render();

    expect(outCommand).toHaveBeenCalledWith({
      type: OutCommand.setSystemDeepLink,
      data: { system_id: '2' },
    });

    outCommand.mockClear();
    window.history.replaceState({}, '', '/map?system=2');
    render();
    state = { ...state, selectedSystems: ['1', '2'] };
    render();
    expect(outCommand).toHaveBeenCalledWith({ type: OutCommand.setSystemDeepLink, data: { system_id: null } });
  });

  it('keeps an invalid initial query untouched until selection changes', () => {
    window.history.replaceState({}, '', '/map?system=bad');
    render();
    expect(mockedEmitMapEvent).not.toHaveBeenCalled();
    expect(outCommand).not.toHaveBeenCalled();

    state = { ...state, selectedSystems: ['1'] };
    render();
    expect(outCommand).toHaveBeenCalledWith({
      type: OutCommand.setSystemDeepLink,
      data: { system_id: '1' },
    });
  });

  it('does not restore a valid system ID that is outside the current map', () => {
    window.history.replaceState({}, '', '/map?system=3');
    render();

    expect(mockedEmitMapEvent).not.toHaveBeenCalled();
    expect(outCommand).not.toHaveBeenCalled();
  });

  it('clears selection when browser history restores a URL with no system query', () => {
    window.history.replaceState({}, '', '/map?system=1');
    render();
    state = { ...state, selectedSystems: ['1'] };
    render();

    outCommand.mockClear();
    window.history.replaceState({}, '', '/map');
    act(() =>
      window.dispatchEvent(new CustomEvent('phx:navigate', { detail: { href: window.location.href, pop: true } })),
    );
    expect(mockedEmitMapEvent).toHaveBeenLastCalledWith({ name: 'select_systems', data: { systems: [] } });

    state = { ...state, selectedSystems: [] };
    render();
    expect(outCommand).not.toHaveBeenCalled();
  });

  it('does not apply LiveView replace patches back into selection', () => {
    window.history.replaceState({}, '', '/map?system=1');
    render();
    state = { ...state, selectedSystems: ['1'] };
    render();
    state = { ...state, selectedSystems: ['1', '2'] };
    render();
    expect(outCommand).toHaveBeenCalledWith({ type: OutCommand.setSystemDeepLink, data: { system_id: null } });

    mockedEmitMapEvent.mockClear();
    act(() =>
      window.dispatchEvent(new CustomEvent('phx:navigate', { detail: { href: 'http://localhost/map', pop: false } })),
    );
    expect(mockedEmitMapEvent).not.toHaveBeenCalled();
  });

  it.each(['/map?system=bad', '/map?system=1&system=2'])('does not apply an invalid browser-pop query: %s', href => {
    render();
    mockedEmitMapEvent.mockClear();
    outCommand.mockClear();

    window.history.replaceState({}, '', href);
    act(() =>
      window.dispatchEvent(new CustomEvent('phx:navigate', { detail: { href: window.location.href, pop: true } })),
    );

    expect(mockedEmitMapEvent).not.toHaveBeenCalled();
    expect(outCommand).not.toHaveBeenCalled();
  });

  it('restores a valid browser-pop query without patching the previous selection', () => {
    render();
    state = { ...state, selectedSystems: ['2'] };
    render();
    outCommand.mockClear();
    mockedEmitMapEvent.mockClear();

    window.history.replaceState({}, '', '/map?system=1');
    act(() =>
      window.dispatchEvent(new CustomEvent('phx:navigate', { detail: { href: window.location.href, pop: true } })),
    );

    expect(mockedEmitMapEvent).toHaveBeenCalledWith({
      name: 'select_systems',
      data: { systems: ['1'], delay: 200 },
    });
    expect(outCommand).not.toHaveBeenCalled();
  });
});
