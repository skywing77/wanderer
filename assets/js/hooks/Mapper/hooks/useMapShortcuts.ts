import type { AvailableMap } from '@/hooks/Mapper/types';
import { useEffect, useRef } from 'react';

export enum MapShortcutAction {
  search = 'search',
  addSystem = 'addSystem',
  deleteSystems = 'deleteSystems',
  toggleFullscreen = 'toggleFullscreen',
  previousMap = 'previousMap',
  nextMap = 'nextMap',
  showHelp = 'showHelp',
}

type MapShortcutHandler = (event: KeyboardEvent) => boolean;

export type MapShortcutHandlers = Partial<Record<MapShortcutAction, MapShortcutHandler>>;

interface UseMapShortcutsOptions {
  enabled: boolean;
  handlers: MapShortcutHandlers;
}

const hasNoModifiers = (event: KeyboardEvent) => !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;

const INTERACTIVE_SHORTCUT_TARGET =
  'button, a, input, textarea, select, [contenteditable], [role="button"], [role="textbox"], [role="combobox"]';

export const matchMapShortcut = (event: KeyboardEvent): MapShortcutAction | null => {
  if (event.defaultPrevented || event.repeat || event.isComposing || event.getModifierState('AltGraph')) {
    return null;
  }

  if (event.key === '/' && hasNoModifiers(event)) {
    return MapShortcutAction.search;
  }

  // `?` normally arrives with Shift held, so only exclude conflicting modifiers.
  if (event.key === '?' && !event.altKey && !event.ctrlKey && !event.metaKey) {
    return MapShortcutAction.showHelp;
  }

  if (event.key === '2' && event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
    return MapShortcutAction.addSystem;
  }

  if (event.key.toLowerCase() === 'd' && (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey) {
    return MapShortcutAction.deleteSystems;
  }

  if (event.key === 'Enter' && event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
    return MapShortcutAction.toggleFullscreen;
  }

  if (event.altKey && event.shiftKey && !event.ctrlKey && !event.metaKey) {
    if (event.key === 'ArrowLeft') {
      return MapShortcutAction.previousMap;
    }

    if (event.key === 'ArrowRight') {
      return MapShortcutAction.nextMap;
    }
  }

  return null;
};

export const isEditableShortcutTarget = (target: EventTarget | null): boolean => {
  if (!(target instanceof Element)) {
    return false;
  }

  if (target.closest('input, textarea, select, [role="textbox"], [role="combobox"]')) {
    return true;
  }

  const contentEditable = target.closest('[contenteditable]');
  return contentEditable != null && contentEditable.getAttribute('contenteditable') !== 'false';
};

export const focusShortcutScope = (target: EventTarget | null, scope: HTMLElement): boolean => {
  if (target instanceof Element && target.closest(INTERACTIVE_SHORTCUT_TARGET)) {
    return false;
  }

  scope.focus({ preventScroll: true });
  return true;
};

export const getAdjacentMapSlug = (
  maps: AvailableMap[],
  activeSlug: string | null,
  direction: -1 | 1,
): string | null => {
  if (maps.length < 2 || activeSlug == null) {
    return null;
  }

  const activeIndex = maps.findIndex(map => map.slug === activeSlug);
  if (activeIndex === -1) {
    return null;
  }

  return maps[(activeIndex + direction + maps.length) % maps.length].slug;
};

export const toggleFullscreen = (fullscreenDocument: Document = document): boolean => {
  try {
    const operation = fullscreenDocument.fullscreenElement
      ? fullscreenDocument.exitFullscreen?.bind(fullscreenDocument)
      : fullscreenDocument.documentElement.requestFullscreen?.bind(fullscreenDocument.documentElement);

    if (operation == null) {
      return false;
    }

    void Promise.resolve(operation()).catch(() => undefined);
    return true;
  } catch {
    return false;
  }
};

export const useMapShortcuts = ({ enabled, handlers }: UseMapShortcutsOptions) => {
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      const action = matchMapShortcut(event);
      if (action == null || isEditableShortcutTarget(event.target)) {
        return;
      }

      if (handlersRef.current[action]?.(event)) {
        event.preventDefault();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled]);
};
