import { sortOnlineFunc } from '@/hooks/Mapper/components/hooks/useGetOwnOnlineCharacters.ts';
import { useMapRootState } from '@/hooks/Mapper/mapRootProvider';
import { WithChildren } from '@/hooks/Mapper/types/common.ts';
import { AvailableThemes } from '@/hooks/Mapper/mapRootProvider/types.ts';
import clsx from 'clsx';
import { useMemo } from 'react';
import { Characters } from '../characters/Characters';
import { type AvailableMap, MapTabs } from './MapTabs';

const MAP_TAB_FIXTURES: AvailableMap[] = [
  { name: 'Pathfinder UI Baseline', slug: 'pathfinder-ui-baseline', scopes: ['wormholes'] },
  { name: 'Pathfinder UI Secondary', slug: 'pathfinder-ui-secondary', scopes: ['wormholes', 'null'] },
  { name: 'Empire Routes', slug: 'empire-routes', scopes: ['hi', 'low'] },
];

const ignoreFixtureSelection = () => undefined;

const Topbar = ({ children }: WithChildren) => {
  const {
    data: { characters, userCharacters, map_slug },
    storedSettings: { interfaceSettings },
  } = useMapRootState();

  const charsToShow = useMemo(() => {
    return characters.filter(x => userCharacters.includes(x.eve_id)).sort(sortOnlineFunc);
  }, [characters, userCharacters]);

  const TopbarElement = interfaceSettings.theme === AvailableThemes.pathfinder ? 'header' : 'nav';

  return (
    <TopbarElement
      className={clsx(
        'px-2 flex items-center justify-center min-w-0 h-12 pointer-events-auto',
        'border-b border-stone-800 bg-gray-800 bg-opacity-5',
        'bg-opacity-70 bg-neutral-900',
      )}
    >
      {interfaceSettings.theme === AvailableThemes.pathfinder ? (
        <MapTabs maps={MAP_TAB_FIXTURES} activeSlug={map_slug ?? ''} onSelect={ignoreFixtureSelection} />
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
