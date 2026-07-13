import clsx from 'clsx';

import type { AvailableMap, MapScope } from '@/hooks/Mapper/types/mapHandlers.ts';
import classes from './MapTabs.module.scss';

export type { AvailableMap } from '@/hooks/Mapper/types/mapHandlers.ts';

interface MapTabsProps {
  maps: AvailableMap[];
  activeSlug: string;
  onSelect: (slug: string) => void;
}

const SCOPE_HINTS: Record<MapScope, { label: string; shortLabel: string }> = {
  wormholes: { label: 'Wormhole space', shortLabel: 'WH' },
  hi: { label: 'High-security space', shortLabel: 'HS' },
  low: { label: 'Low-security space', shortLabel: 'LS' },
  null: { label: 'Null-security space', shortLabel: 'NS' },
  pochven: { label: 'Pochven', shortLabel: 'P' },
};

export const MapTabs = ({ maps, activeSlug, onSelect }: MapTabsProps) => (
  <nav className={classes.Wrapper} aria-label="Maps">
    <div className={classes.Tabs}>
      {maps.map(map => {
        const active = map.slug === activeSlug;

        return (
          <button
            key={map.slug}
            type="button"
            className={clsx(classes.Tab, active && classes.Active)}
            aria-current={active ? 'page' : undefined}
            onClick={() => !active && onSelect(map.slug)}
          >
            {map.scopes.length > 0 && (
              <span className={classes.ScopeHints} aria-hidden="true">
                {map.scopes.map(scope => {
                  const hint = SCOPE_HINTS[scope];

                  return (
                    <span key={scope} className={classes.ScopeHint} data-scope={scope} title={hint.label}>
                      {hint.shortLabel}
                    </span>
                  );
                })}
              </span>
            )}
            <span className={classes.Name} title={map.name}>
              {map.name}
            </span>
          </button>
        );
      })}
    </div>
  </nav>
);
