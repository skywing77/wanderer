import { sortOnlineFunc } from '@/hooks/Mapper/components/hooks/useGetOwnOnlineCharacters.ts';
import { useMapRootState } from '@/hooks/Mapper/mapRootProvider';
import { OutCommand } from '@/hooks/Mapper/types';
import { WithChildren } from '@/hooks/Mapper/types/common.ts';
import { AvailableThemes } from '@/hooks/Mapper/mapRootProvider/types.ts';
import clsx from 'clsx';
import { useCallback, useMemo } from 'react';
import { Characters } from '../characters/Characters';
import { MapTabs } from './MapTabs';

const Topbar = ({ children }: WithChildren) => {
  const {
    data: { characters, userCharacters, map_slug, availableMaps },
    outCommand,
    storedSettings: { interfaceSettings },
  } = useMapRootState();

  const charsToShow = useMemo(() => {
    return characters.filter(x => userCharacters.includes(x.eve_id)).sort(sortOnlineFunc);
  }, [characters, userCharacters]);

  const TopbarElement = interfaceSettings.theme === AvailableThemes.pathfinder ? 'header' : 'nav';
  const handleMapSelect = useCallback(
    (slug: string) => {
      void outCommand({ type: OutCommand.changeMap, data: { map_slug: slug } });
    },
    [outCommand],
  );

  return (
    <TopbarElement
      className={clsx(
        'px-2 flex items-center justify-center min-w-0 h-12 pointer-events-auto',
        'border-b border-stone-800 bg-gray-800 bg-opacity-5',
        'bg-opacity-70 bg-neutral-900',
      )}
    >
      {interfaceSettings.theme === AvailableThemes.pathfinder ? (
        <MapTabs maps={availableMaps} activeSlug={map_slug ?? ''} onSelect={handleMapSelect} />
      ) : (
        <span className="flex-1"></span>
      )}
      <span className="mr-2"></span>
      <div className="flex gap-1 items-center">
        <Characters data={charsToShow} />
      </div>

      {children}
    </TopbarElement>
  );
};

// eslint-disable-next-line react/display-name
export default Topbar;
