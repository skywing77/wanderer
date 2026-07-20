import { sortOnlineFunc } from '@/hooks/Mapper/components/hooks/useGetOwnOnlineCharacters.ts';
import { useMapRootState } from '@/hooks/Mapper/mapRootProvider';
import { OutCommand } from '@/hooks/Mapper/types';
import { WithChildren } from '@/hooks/Mapper/types/common.ts';
import { AvailableThemes } from '@/hooks/Mapper/mapRootProvider/types.ts';
import clsx from 'clsx';
import { ReactNode, useCallback, useMemo } from 'react';
import { Characters } from '../characters/Characters';
import { MapTabs } from './MapTabs';
import { TqStatus } from './TqStatus';
import classes from './Topbar.module.scss';

interface TopbarProps extends WithChildren {
  // Pathfinder-theme header menu (TopbarMenu); the Default layout ignores it.
  menu?: ReactNode;
}

const Topbar = ({ children, menu }: TopbarProps) => {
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

  if (interfaceSettings.theme === AvailableThemes.pathfinder) {
    return (
      <header className={clsx(classes.Header, 'pointer-events-auto')}>
        <div className={classes.HeaderRow}>
          {/* The LiveView-rendered top controls (sidebar toggle + map picker)
              overlay this area from outside the theme root; keep it clear. */}
          <div className={classes.HeaderSpacer} aria-hidden="true" />

          <div className={classes.HeaderActions}>
            <TqStatus />
            <div className="flex gap-1 items-center">
              <Characters data={charsToShow} />
            </div>
            {children}
            {menu}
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
