import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import type { AvailableMap } from '@/hooks/Mapper/types';
import {
  focusShortcutScope,
  getAdjacentMapSlug,
  isEditableShortcutTarget,
  MapShortcutAction,
  matchMapShortcut,
  toggleFullscreen,
  useMapShortcuts,
  type MapShortcutHandlers,
} from './useMapShortcuts';

const actEnvironment = globalThis as typeof globalThis & {
  IS_REACT_ACT_ENVIRONMENT?: boolean;
};

let previousActEnvironment: boolean | undefined;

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

const maps: AvailableMap[] = [
  { name: 'One', slug: 'one', scopes: [] },
  { name: 'Two', slug: 'two', scopes: [] },
  { name: 'Three', slug: 'three', scopes: [] },
];

const keyboardEvent = (key: string, init: KeyboardEventInit = {}) =>
  new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });

describe('matchMapShortcut', () => {
  it.each([
    ['/', {}, MapShortcutAction.search],
    ['?', { shiftKey: true }, MapShortcutAction.showHelp],
    ['2', { altKey: true }, MapShortcutAction.addSystem],
    ['d', { ctrlKey: true }, MapShortcutAction.deleteSystems],
    ['D', { metaKey: true }, MapShortcutAction.deleteSystems],
    ['Enter', { altKey: true }, MapShortcutAction.toggleFullscreen],
    ['ArrowLeft', { altKey: true, shiftKey: true }, MapShortcutAction.previousMap],
    ['ArrowRight', { altKey: true, shiftKey: true }, MapShortcutAction.nextMap],
  ])('matches %s with the exact modifiers', (key, init, expected) => {
    expect(matchMapShortcut(keyboardEvent(key, init))).toBe(expected);
  });

  it('rejects extra modifiers, repeats, composition, and pre-handled events', () => {
    expect(matchMapShortcut(keyboardEvent('/', { ctrlKey: true }))).toBeNull();
    expect(matchMapShortcut(keyboardEvent('2', { altKey: true, shiftKey: true }))).toBeNull();
    expect(matchMapShortcut(keyboardEvent('d', { ctrlKey: true, altKey: true }))).toBeNull();
    expect(matchMapShortcut(keyboardEvent('Enter', { altKey: true, repeat: true }))).toBeNull();
    expect(matchMapShortcut(keyboardEvent('?', { isComposing: true }))).toBeNull();

    const handled = keyboardEvent('/');
    handled.preventDefault();
    expect(matchMapShortcut(handled)).toBeNull();

    const altGraph = keyboardEvent('2', { altKey: true });
    jest.spyOn(altGraph, 'getModifierState').mockReturnValue(true);
    expect(matchMapShortcut(altGraph)).toBeNull();
  });
});

describe('shortcut guards and helpers', () => {
  it('recognizes editable targets and their descendants', () => {
    const input = document.createElement('input');
    const select = document.createElement('select');
    const editor = document.createElement('div');
    const child = document.createElement('span');
    editor.setAttribute('contenteditable', 'true');
    editor.appendChild(child);

    expect(isEditableShortcutTarget(input)).toBe(true);
    expect(isEditableShortcutTarget(select)).toBe(true);
    expect(isEditableShortcutTarget(child)).toBe(true);
    expect(isEditableShortcutTarget(document.body)).toBe(false);
  });

  it('wraps map tabs and leaves missing or single tabs alone', () => {
    expect(getAdjacentMapSlug(maps, 'one', -1)).toBe('three');
    expect(getAdjacentMapSlug(maps, 'three', 1)).toBe('one');
    expect(getAdjacentMapSlug([], null, 1)).toBeNull();
    expect(getAdjacentMapSlug(maps.slice(0, 1), 'one', 1)).toBeNull();
    expect(getAdjacentMapSlug(maps, 'missing', 1)).toBeNull();
  });

  it('focuses a shortcut scope without stealing focus from interactive controls', () => {
    const scope = document.createElement('div');
    const surface = document.createElement('span');
    const button = document.createElement('button');
    scope.tabIndex = -1;
    scope.append(surface, button);
    document.body.appendChild(scope);

    expect(focusShortcutScope(surface, scope)).toBe(true);
    expect(document.activeElement).toBe(scope);

    button.focus();
    expect(focusShortcutScope(button, scope)).toBe(false);
    expect(document.activeElement).toBe(button);
    scope.remove();
  });

  it('enters and exits fullscreen only when the API is available', () => {
    const requestFullscreen = jest.fn().mockResolvedValue(undefined);
    const exitFullscreen = jest.fn().mockResolvedValue(undefined);
    const fullscreenDocument = {
      documentElement: { requestFullscreen },
      fullscreenElement: null,
      exitFullscreen,
    } as unknown as Document;

    expect(toggleFullscreen(fullscreenDocument)).toBe(true);
    expect(requestFullscreen).toHaveBeenCalledTimes(1);

    Object.defineProperty(fullscreenDocument, 'fullscreenElement', { value: {}, configurable: true });
    expect(toggleFullscreen(fullscreenDocument)).toBe(true);
    expect(exitFullscreen).toHaveBeenCalledTimes(1);

    expect(toggleFullscreen({ documentElement: {}, fullscreenElement: null } as unknown as Document)).toBe(false);
  });
});

describe('useMapShortcuts', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  const Harness = ({ enabled, handlers }: { enabled: boolean; handlers: MapShortcutHandlers }) => {
    useMapShortcuts({ enabled, handlers });
    return null;
  };

  it('prevents the browser action only when an enabled handler succeeds', () => {
    const search = jest.fn().mockReturnValue(true);
    act(() => root.render(<Harness enabled handlers={{ [MapShortcutAction.search]: search }} />));

    const handled = keyboardEvent('/');
    window.dispatchEvent(handled);
    expect(search).toHaveBeenCalledTimes(1);
    expect(handled.defaultPrevented).toBe(true);

    search.mockReturnValue(false);
    const ignored = keyboardEvent('/');
    window.dispatchEvent(ignored);
    expect(ignored.defaultPrevented).toBe(false);

    act(() => root.render(<Harness enabled={false} handlers={{ [MapShortcutAction.search]: search }} />));
    const disabled = keyboardEvent('/');
    window.dispatchEvent(disabled);
    expect(search).toHaveBeenCalledTimes(2);
    expect(disabled.defaultPrevented).toBe(false);
  });

  it('ignores shortcuts dispatched from editable controls', () => {
    const search = jest.fn().mockReturnValue(true);
    act(() => root.render(<Harness enabled handlers={{ [MapShortcutAction.search]: search }} />));

    const input = document.createElement('input');
    document.body.appendChild(input);
    const event = keyboardEvent('/');
    input.dispatchEvent(event);

    expect(search).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
    input.remove();
  });
});
