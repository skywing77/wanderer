import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { KeyboardShortcutsDialog } from './KeyboardShortcutsDialog';
import { SHORTCUT_GROUPS } from './constants';

const actEnvironment = globalThis as typeof globalThis & {
  IS_REACT_ACT_ENVIRONMENT?: boolean;
};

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
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe('KeyboardShortcutsDialog', () => {
  it('renders every shortcut group and key', () => {
    act(() => root.render(<KeyboardShortcutsDialog visible onHide={jest.fn()} />));

    expect(document.body.textContent).toContain('Keyboard Shortcuts');
    for (const group of SHORTCUT_GROUPS) {
      expect(document.body.textContent).toContain(group.title);
      for (const shortcut of group.shortcuts) {
        expect(document.body.textContent).toContain(shortcut.description);
      }
    }

    const groups: ReadonlyArray<{ shortcuts: ReadonlyArray<{ keys: readonly string[] }> }> = SHORTCUT_GROUPS;
    const expectedKeyCount = groups.reduce(
      (total, group) => total + group.shortcuts.reduce((subtotal, shortcut) => subtotal + shortcut.keys.length, 0),
      0,
    );
    expect(document.querySelectorAll('kbd')).toHaveLength(expectedKeyCount);
  });

  it('routes Escape through the dialog hide callback', () => {
    const onHide = jest.fn();
    act(() => root.render(<KeyboardShortcutsDialog visible onHide={onHide} />));

    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
    });

    expect(onHide).toHaveBeenCalledTimes(1);
  });
});
