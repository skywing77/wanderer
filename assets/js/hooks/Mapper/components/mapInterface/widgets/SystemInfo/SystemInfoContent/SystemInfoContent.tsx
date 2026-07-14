import { useMapRootState } from '@/hooks/Mapper/mapRootProvider';
import { isWormholeSpace } from '@/hooks/Mapper/components/map/helpers/isWormholeSpace.ts';
import { useMemo } from 'react';
import { getSystemById, sortWHClasses } from '@/hooks/Mapper/helpers';
import { InfoDrawer, MarkdownTextViewer, WHClassView, WHEffectView } from '@/hooks/Mapper/components/ui-kit';
import { getSystemStaticInfo } from '@/hooks/Mapper/mapRootProvider/hooks/useLoadSystemStatic';
import { AvailableThemes } from '@/hooks/Mapper/mapRootProvider/types.ts';
import clsx from 'clsx';
import styles from './SystemInfoContent.module.scss';

interface SystemInfoContentProps {
  systemId: string;
  onEditClick?(): void;
}
export const SystemInfoContent = ({ systemId }: SystemInfoContentProps) => {
  const {
    data: { systems, wormholesData },
    storedSettings: { interfaceSettings },
  } = useMapRootState();

  const sys = getSystemById(systems, systemId)! || {};
  const systemStaticInfo = getSystemStaticInfo(systemId)!;
  const { description } = sys;
  const {
    system_class,
    region_name,
    constellation_name,
    statics,
    effect_name,
    effect_power,
    security,
    type_description,
  } = systemStaticInfo || {};
  const isWH = isWormholeSpace(system_class);
  const isPathfinderTheme = interfaceSettings.theme === AvailableThemes.pathfinder;
  const sortedStatics = useMemo(() => sortWHClasses(wormholesData, statics), [wormholesData, statics]);

  return (
    <div className={clsx(styles.Content, 'flex flex-col gap-1 p-2')}>
      <InfoDrawer title="Constellation & Region" className={styles.Section} labelClassName={styles.SectionLabel}>
        {constellation_name} / {region_name}
      </InfoDrawer>

      {isPathfinderTheme && (
        <>
          <InfoDrawer title="System" className={styles.Section} labelClassName={styles.SectionLabel}>
            {type_description || (isWH ? `Wormhole class ${system_class}` : `Security space ${security}`)}
          </InfoDrawer>

          <InfoDrawer title="Security" className={styles.Section} labelClassName={styles.SectionLabel}>
            <span className={styles.SecurityValue}>{isWH ? 'Wormhole space' : security}</span>
          </InfoDrawer>
        </>
      )}

      {isWH && (
        <InfoDrawer
          title={isPathfinderTheme ? 'Static wormholes' : 'Statics'}
          className={styles.Section}
          labelClassName={styles.SectionLabel}
        >
          <div className={clsx(styles.Statics, 'flex gap-1')}>
            {sortedStatics.map(x => (
              <WHClassView key={x} whClassName={x} />
            ))}
          </div>
        </InfoDrawer>
      )}

      {isWH && effect_name && (
        <InfoDrawer title="Effect" className={styles.Section} labelClassName={styles.SectionLabel}>
          <WHEffectView effectName={effect_name} effectPower={effect_power} />
        </InfoDrawer>
      )}

      {description && (
        <InfoDrawer
          title={
            <div className="flex gap-1 items-center">
              <div>Description</div>
            </div>
          }
          className={styles.Description}
          labelClassName={styles.SectionLabel}
        >
          <MarkdownTextViewer>{description}</MarkdownTextViewer>
        </InfoDrawer>
      )}
    </div>
  );
};
