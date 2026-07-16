import { ExtendedSystemSignature, SignatureGroup } from '@/hooks/Mapper/types';
import clsx from 'clsx';
import { getRowBackgroundColor } from './getRowBackgroundColor';
import classes from './rowStyles.module.scss';

const groupClasses: Partial<Record<SignatureGroup, string>> = {
  [SignatureGroup.CosmicSignature]: 'pf-signature-group-cosmic',
  [SignatureGroup.Wormhole]: 'pf-signature-group-wormhole',
  [SignatureGroup.CombatSite]: 'pf-signature-group-combat',
  [SignatureGroup.RelicSite]: 'pf-signature-group-relic',
  [SignatureGroup.DataSite]: 'pf-signature-group-data',
  [SignatureGroup.GasSite]: 'pf-signature-group-gas',
  [SignatureGroup.OreSite]: 'pf-signature-group-ore',
};

export function getSignatureRowClass(
  row: ExtendedSystemSignature,
  selectedSignatures: ExtendedSystemSignature[],
  colorByType?: boolean,
  // Pathfinder-only: also color the "Updated" column by its own freshness,
  // the same way the "Added" column has always been colored (both themes,
  // pre-existing behavior - left untouched above). Gating this parameter to
  // the Pathfinder theme at the call site keeps Default's Updated column
  // exactly as it renders today.
  showUpdatedFreshness?: boolean,
): string {
  const isSelected = selectedSignatures.some(s => s.eve_id === row.eve_id);

  const baseCls = [
    classes.TableRowCompact,
    getRowBackgroundColor(row.inserted_at ? new Date(row.inserted_at) : undefined),
    showUpdatedFreshness
      ? getRowBackgroundColor(row.updated_at ? new Date(row.updated_at) : undefined, 'ssc-updated')
      : undefined,
    colorByType ? groupClasses[row.group] : undefined,
    'transition duration-200 my-2 hover:bg-purple-400/20',
  ];

  if (isSelected) {
    return clsx([...baseCls, 'bg-violet-400/40 hover:bg-violet-300/40']);
  }

  if (row.deleted) {
    return clsx([...baseCls, 'bg-red-400/40 hover:bg-red-400/50']);
  }

  // Apply color by type styling if enabled
  if (colorByType) {
    switch (row.group) {
      case SignatureGroup.CosmicSignature:
        return clsx([...baseCls, '[&_td:nth-child(-n+3)]:text-rose-400 [&_td:nth-child(-n+3)]:hover:text-rose-300']);
      case SignatureGroup.Wormhole:
        return clsx([...baseCls, '[&_td:nth-child(-n+3)]:text-sky-300 [&_td:nth-child(-n+3)]:hover:text-sky-200']);
      case SignatureGroup.CombatSite:
      case SignatureGroup.RelicSite:
      case SignatureGroup.DataSite:
      case SignatureGroup.GasSite:
      case SignatureGroup.OreSite:
        return clsx([...baseCls, '[&_td:nth-child(-n+4)]:text-lime-400 [&_td:nth-child(-n+4)]:hover:text-lime-300']);
    }

    // Default for color by type - apply same color as CosmicSignature (red) and small text size
    return clsx([...baseCls, '[&_td:nth-child(-n+3)]:text-rose-400/100']);
  }

  // Original styling when color by type is disabled
  return clsx(...baseCls);
}
