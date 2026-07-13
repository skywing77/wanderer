import { sortOnlineFunc } from '@/hooks/Mapper/components/hooks/useGetOwnOnlineCharacters.ts';
import { useMapRootState } from '@/hooks/Mapper/mapRootProvider';
import { OutCommand } from '@/hooks/Mapper/types';
import { WithChildren } from '@/hooks/Mapper/types/common.ts';
import { AvailableThemes } from '@/hooks/Mapper/mapRootProvider/types.ts';
import clsx from 'clsx';
import { useCallback, useMemo } from 'react';
import { Characters } from '../characters/Characters';
import { MapTabs } from './MapTabs';
import classes from './Topbar.module.scss';

const Topbar = ({ children }: WithChildren) => {
  const {
    data: { characters, userCharacters, map_slug, availableMaps },
    outCommand,
    storedSettings: { interfaceSettings },
  } = useMapRootState();

  const charsToShow = useMemo(() => {
    return characters.filter(x => userCharacters.includes(x.eve_id)).sort(sortOnlineFunc);
  }, [characters, userCharacters]);

  const handleMapSelect = useCallback(
    (slug: string) => {
      void outCommand({ type: OutCommand.changeMap, data: { map_slug: slug } });
    },
    [outCommand],
  );

  const currentMapName = useMemo(() => {
    if (!map_slug) {
      return '';
    }
    return availableMaps.find(map => map.slug === map_slug)?.name ?? map_slug;
  }, [availableMaps, map_slug]);

  if (interfaceSettings.theme === AvailableThemes.pathfinder) {
    return (
      <header className={clsx(classes.Header, 'pointer-events-auto')}>
        <div className={classes.HeaderRow}>
          <div className={classes.Brand}>
            <span className={classes.BrandMark} aria-hidden="true">
              W
            </span>
            <span className={classes.MapName} title={currentMapName || undefined}>
              {currentMapName}
            </span>
          </div>

          <div className={classes.HeaderActions}>
            <div className="flex gap-1 items-center">
              <Characters data={charsToShow} />
            </div>
            {children}
            {/* Reserved for P2-5: wire up the RightBar -> header menu migration. */}
            <button type="button" className={classes.MenuToggle} aria-label="Menu" disabled>
              <i className="pi pi-bars" />
            </button>
          </div>
        </div>

        <MapTabs maps={availableMaps} activeSlug={map_slug ?? ''} onSelect={handleMapSelect} />
      </header>
    );
  }

  return (
    <nav
      className={clsx(
        'px-2 flex items-center justify-center min-w-0 h-12 pointer-events-auto',
        'border-b border-stone-800 bg-gray-800 bg-opacity-5',
        'bg-opacity-70 bg-neutral-900',
      )}
    >
      <span className="flex-1"></span>
      <span className="mr-2"></span>
      <div className="flex gap-1 items-center">
        <Characters data={charsToShow} />
      </div>

      {children}
    </nav>
  );
};

// eslint-disable-next-line react/display-name
export default Topbar;
