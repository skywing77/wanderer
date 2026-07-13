import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { type AvailableMap, MapTabs } from './MapTabs';

const maps: AvailableMap[] = [
  { name: 'Pathfinder UI Baseline', slug: 'pathfinder-ui-baseline', scopes: ['wormholes'] },
  { name: 'Empire Routes', slug: 'empire-routes', scopes: ['hi', 'low'] },
];

const actEnvironment = globalThis as typeof globalThis & {
  IS_REACT_ACT_ENVIRONMENT?: boolean;
};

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
  jest.restoreAllMocks();
});

const renderTabs = (activeSlug: string, onSelect = jest.fn(), data = maps) => {
  act(() => root.render(<MapTabs maps={data} activeSlug={activeSlug} onSelect={onSelect} />));
  return onSelect;
};

describe('MapTabs', () => {
  it('renders map navigation with one current-page button', () => {
    renderTabs('pathfinder-ui-baseline');

    const navigation = container.querySelector('nav[aria-label="Maps"]');
    const buttons = Array.from(container.querySelectorAll('button'));
    const current = container.querySelectorAll('[aria-current="page"]');

    expect(navigation).not.toBeNull();
    expect(buttons).toHaveLength(2);
    expect(buttons.every(button => button.tagName === 'BUTTON' && button.type === 'button')).toBe(true);
    expect(current).toHaveLength(1);
    expect(current[0].textContent).toContain('Pathfinder UI Baseline');
  });

  it('selects an inactive map and ignores the active map', () => {
    const onSelect = renderTabs('pathfinder-ui-baseline');
    const buttons = Array.from(container.querySelectorAll('button'));

    act(() => buttons[0].click());
    expect(onSelect).not.toHaveBeenCalled();

    act(() => buttons[1].click());
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith('empire-routes');
  });

  it('keeps native button focus and supports an empty map list', () => {
    renderTabs('pathfinder-ui-baseline');
    const button = container.querySelector('button');

    act(() => button?.focus());
    expect(document.activeElement).toBe(button);

    renderTabs('', jest.fn(), []);
    expect(container.querySelector('nav[aria-label="Maps"]')).not.toBeNull();
    expect(container.querySelectorAll('button')).toHaveLength(0);
  });
});
