import { emitMapEvent } from '@/hooks/Mapper/events';
import { useMapRootState } from '@/hooks/Mapper/mapRootProvider';
import { Commands, OutCommand } from '@/hooks/Mapper/types';
import { useCallback, useEffect, useRef } from 'react';

type SystemQuery = string | null | undefined;

const isSystemId = (value: string) => /^[1-9][0-9]*$/.test(value);

// undefined means an invalid or duplicate query parameter; null means it is absent.
export const systemQueryFromUrl = (href: string): SystemQuery => {
  const url = new URL(href, window.location.origin);
  const values = url.searchParams.getAll('system');

  if (values.length === 0) {
    return null;
  }

  if (values.length !== 1 || !isSystemId(values[0])) {
    return undefined;
  }

  return values[0];
};

const selectedSignature = (systems: string[]) => systems.join(',');

export const useSystemDeepLink = ({ enabled }: { enabled: boolean }) => {
  const {
    data: { systems, selectedSystems },
    outCommand,
  } = useMapRootState();
  const latest = useRef({ enabled, systems, selectedSystems });
  latest.current = { enabled, systems, selectedSystems };
  const state = useRef({
    initialized: false,
    suppressSelection: undefined as string | undefined,
    holdSelection: undefined as string | undefined,
  });

  const applyUrl = useCallback((href: string, initial: boolean) => {
    const { enabled, systems, selectedSystems } = latest.current;

    if (!enabled || systems.length === 0) {
      return;
    }

    const query = systemQueryFromUrl(href);
    const currentSelection = selectedSignature(selectedSystems);
    state.current.initialized = true;

    if (query === undefined) {
      // Do not replace malformed links with the current selection. A later user
      // selection is deliberately allowed to recover the URL.
      state.current.holdSelection = currentSelection;
      return;
    }

    if (query === null) {
      if (initial) {
        // Preserve a selection that survived remounting when the initial URL is
        // intentionally not a deep link.
        state.current.holdSelection = currentSelection;
        return;
      }

      state.current.suppressSelection = '';
      emitMapEvent({ name: Commands.selectSystems, data: { systems: [] } });
      return;
    }

    if (!systems.some(system => system.id === query)) {
      // A syntactically valid ID outside this map is still not a restorable link.
      state.current.holdSelection = currentSelection;
      return;
    }

    state.current.holdSelection = undefined;
    state.current.suppressSelection = query;
    emitMapEvent({ name: Commands.selectSystems, data: { systems: [query], delay: 200 } });
  }, []);

  useEffect(() => {
    if (!enabled) {
      state.current.initialized = false;
      state.current.suppressSelection = undefined;
      state.current.holdSelection = undefined;
      return;
    }

    if (!state.current.initialized) {
      applyUrl(window.location.href, true);
    }
  }, [applyUrl, enabled, systems.length]);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const handleNavigate = (event: Event) => {
      const { href = window.location.href, pop = false } =
        (event as CustomEvent<{ href?: string; pop?: boolean }>).detail ?? {};
      if (!pop) {
        return;
      }

      applyUrl(href, false);
    };

    window.addEventListener('phx:navigate', handleNavigate);
    return () => window.removeEventListener('phx:navigate', handleNavigate);
  }, [applyUrl, enabled]);

  useEffect(() => {
    if (!enabled || !state.current.initialized || systems.length === 0) {
      return;
    }

    const signature = selectedSignature(selectedSystems);
    if (state.current.holdSelection !== undefined) {
      if (state.current.holdSelection === signature) {
        return;
      }

      state.current.holdSelection = undefined;
    }

    if (state.current.suppressSelection !== undefined) {
      if (state.current.suppressSelection === signature) {
        state.current.suppressSelection = undefined;
      }

      // The existing map command updates selection asynchronously. Until it has
      // reached the URL-requested selection, never turn the previous selection
      // into a compensating URL patch.
      return;
    }

    const systemId =
      selectedSystems.length === 1 && systems.some(system => system.id === selectedSystems[0])
        ? selectedSystems[0]
        : null;

    // LiveView owns browser history. Avoid asking it to patch an already-current URL.
    if (systemQueryFromUrl(window.location.href) === systemId) {
      return;
    }

    void outCommand({ type: OutCommand.setSystemDeepLink, data: { system_id: systemId } });
  }, [enabled, outCommand, selectedSystems, systems]);
};
