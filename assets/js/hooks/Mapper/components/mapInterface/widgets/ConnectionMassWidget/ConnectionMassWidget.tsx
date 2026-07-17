import React, { useCallback, useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { Widget } from '@/hooks/Mapper/components/mapInterface/components';
import { PassageMassDialog } from '@/hooks/Mapper/components/mapRootContent/components/Connections/PassageMassDialog';
import {
  InfoDrawer,
  SystemView,
  TimeAgo,
  WdEveEntityPortrait,
  WdEveEntityPortraitSize,
  WdEveEntityPortraitType,
  WdImgButton,
} from '@/hooks/Mapper/components/ui-kit';
import { useTheme } from '@/hooks/Mapper/hooks/useTheme.ts';
import { useMapRootState } from '@/hooks/Mapper/mapRootProvider';
import { AvailableThemes } from '@/hooks/Mapper/mapRootProvider/types.ts';
import {
  ConnectionInfoOutput,
  ConnectionOutput,
  ConnectionType,
  OutCommand,
  Passage,
  PassageWithSourceTarget,
} from '@/hooks/Mapper/types';
import classes from './ConnectionMassWidget.module.scss';
import {
  formatSignedMassTons,
  getFilledGaugeSegments,
  getLatestPassageMassKg,
  getMassGaugeLevel,
  getMassGaugePercent,
  getPageCount,
  getPaginationLabel,
  MassGaugeLevel,
  paginateItems,
  sumPassagesMassKg,
} from './helpers';

const GAUGE_SEGMENT_COUNT = 10;
const LOG_PAGE_SIZE = 5;

const sortByDateDesc = (a: string, b: string) => new Date(b).getTime() - new Date(a).getTime();

const UnknownWormholeBadge = () => <span className={classes.UnknownWhBadge}>?</span>;

type FieldValueProps = {
  label: string;
  isPathfinderTheme: boolean;
  children: React.ReactNode;
};

const FieldRow = ({ label, isPathfinderTheme, children }: FieldValueProps) => (
  <div className={clsx(classes.FieldRow, { [classes.FieldRowPf]: isPathfinderTheme })}>
    <span className={classes.FieldLabel}>{label}</span>
    <span className={classes.FieldValue}>{children}</span>
  </div>
);

const Undefined = () => <span className={classes.UndefinedValue}>undefined</span>;
const MassValue = ({ massKg }: { massKg: number }) => (
  <span className={classes.MassValue}>{formatSignedMassTons(massKg)}</span>
);

const GAUGE_LEVEL_CLASS: Record<MassGaugeLevel, string> = {
  normal: classes.GaugeNormal,
  half: classes.GaugeHalf,
  verge: classes.GaugeVerge,
  unknown: classes.GaugeUnknown,
};

const MassGaugeBar = ({ level, filledSegments }: { level: MassGaugeLevel; filledSegments: number }) => (
  <div className={classes.GaugeBar}>
    {Array.from({ length: GAUGE_SEGMENT_COUNT }, (_, i) => (
      <span key={i} className={clsx(classes.GaugeSegment, { [GAUGE_LEVEL_CLASS[level]]: i < filledSegments })} />
    ))}
  </div>
);

type FieldsPanelProps = {
  isPathfinderTheme: boolean;
  gaugeLevel: MassGaugeLevel;
  filledSegments: number;
  loggedMassKg: number;
  shipMassKg: number | undefined;
  hasPassages: boolean;
  lockedAt: string | null;
  lockedByName: string | null;
};

const FieldsPanel = ({
  isPathfinderTheme,
  gaugeLevel,
  filledSegments,
  loggedMassKg,
  shipMassKg,
  hasPassages,
  lockedAt,
  lockedByName,
}: FieldsPanelProps) => (
  <div className={classes.FieldsPanel}>
    {lockedAt && (
      <InfoDrawer title="Save Mass" className={classes.LockedInfo}>
        <TimeAgo timestamp={lockedAt} />
        {lockedByName && <span className="text-neutral-400"> by {lockedByName}</span>}
      </InfoDrawer>
    )}
    <FieldRow label="Wormhole" isPathfinderTheme={isPathfinderTheme}>
      <MassGaugeBar level={gaugeLevel} filledSegments={filledSegments} />
    </FieldRow>
    {/* Wanderer does not store a specific wormhole type per connection (only
        the mass_status bucket used for the gauge above), so an exact total
        capacity is not available from any existing event - shown as the
        reference spec's red "undefined" rather than a fabricated number. */}
    <FieldRow label="Total mass" isPathfinderTheme={isPathfinderTheme}>
      <Undefined />
    </FieldRow>
    <FieldRow label="Logged mass" isPathfinderTheme={isPathfinderTheme}>
      {hasPassages ? <MassValue massKg={loggedMassKg} /> : <Undefined />}
    </FieldRow>
    <FieldRow label="Ship mass" isPathfinderTheme={isPathfinderTheme}>
      {shipMassKg !== undefined ? <MassValue massKg={shipMassKg} /> : <Undefined />}
    </FieldRow>
    {/* Same gap as Total mass - remaining capacity can't be derived without it. */}
    <FieldRow label="Mass left" isPathfinderTheme={isPathfinderTheme}>
      <Undefined />
    </FieldRow>
  </div>
);

type LogRowProps = {
  index: number;
  passage: PassageWithSourceTarget;
  onEdit: () => void;
};

const LogRow = ({ index, passage, onEdit }: LogRowProps) => (
  <div className={classes.LogRow}>
    <span className={classes.ColIndex}>{index}</span>
    <span className={classes.ColMass}>
      {formatSignedMassTons(passage.mass ?? parseInt(passage.ship.ship_type_info.mass, 10))}
    </span>
    <span className={classes.ColLog}>
      <WdEveEntityPortrait
        eveId={passage.character.eve_id}
        type={WdEveEntityPortraitType.character}
        size={WdEveEntityPortraitSize.w18}
      />
      <WdEveEntityPortrait
        eveId={String(passage.ship.ship_type_id)}
        type={WdEveEntityPortraitType.ship}
        size={WdEveEntityPortraitSize.w18}
      />
      <span className={classes.LogName} title={passage.character.name}>
        {passage.character.name}
      </span>
      <span className={classes.LogTime}>
        <TimeAgo timestamp={passage.inserted_at} />
      </span>
    </span>
    <WdImgButton className="pi pi-pencil" width={14} height={14} onClick={onEdit} />
  </div>
);

type EmptyStateProps = {
  isPathfinderTheme: boolean;
};

const EmptyState = ({ isPathfinderTheme }: EmptyStateProps) => {
  if (!isPathfinderTheme) {
    return (
      <div className="w-full h-full flex items-center justify-center select-none text-center text-stone-400/80 text-sm">
        No connection selected
      </div>
    );
  }

  return (
    <div className={classes.EmptyState}>
      <div className={classes.EmptyStateHint}>+ add connection</div>
      <div className={classes.EmptyStateKeys}>
        <span className={classes.KeyCap}>ctrl</span>
        <span>+</span>
        <span className={classes.KeyCap}>click</span>
      </div>
    </div>
  );
};

export const ConnectionMassWidget = () => {
  const {
    data: { connections, selectedConnections },
    outCommand,
  } = useMapRootState();

  const theme = useTheme();
  const isPathfinderTheme = theme === AvailableThemes.pathfinder;

  const [passages, setPassages] = useState<Passage[]>([]);
  const [info, setInfo] = useState<ConnectionInfoOutput | null>(null);
  const [editingPassage, setEditingPassage] = useState<PassageWithSourceTarget | null>(null);
  const [page, setPage] = useState(0);

  const selected = selectedConnections[0];

  const cnInfo = useMemo(() => {
    if (!selected) {
      return null;
    }

    return connections.find(x => x.source === selected.source && x.target === selected.target) ?? null;
  }, [connections, selected]);

  const isWormhole = cnInfo?.type === ConnectionType.wormhole;

  const loadInfo = useCallback(
    async (from: string, to: string) => {
      const result = await outCommand<ConnectionInfoOutput>({
        type: OutCommand.getConnectionInfo,
        data: { from, to },
      });
      setInfo(result);
    },
    [outCommand],
  );

  const loadPassages = useCallback(
    async (from: string, to: string) => {
      const result = await outCommand<ConnectionOutput>({
        type: OutCommand.getPassages,
        data: { from, to },
      });
      setPassages([...result.passages].sort((a, b) => sortByDateDesc(a.inserted_at, b.inserted_at)));
    },
    [outCommand],
  );

  useEffect(() => {
    setPage(0);
    setEditingPassage(null);

    if (!cnInfo) {
      setPassages([]);
      setInfo(null);
      return;
    }

    loadInfo(cnInfo.source, cnInfo.target);
    loadPassages(cnInfo.source, cnInfo.target);
    // info is fetched for parity with the Connections dialog (locked/EOL data);
    // not currently surfaced in the compact widget but kept for future reuse.
  }, [cnInfo, loadInfo, loadPassages]);

  const preparedPassages = useMemo<PassageWithSourceTarget[]>(() => {
    if (!cnInfo) {
      return [];
    }

    return passages.map(x => ({
      ...x,
      source: x.from ? cnInfo.target : cnInfo.source,
      target: x.from ? cnInfo.source : cnInfo.target,
    }));
  }, [cnInfo, passages]);

  const loggedMassKg = useMemo(() => sumPassagesMassKg(passages), [passages]);
  const shipMassKg = useMemo(() => getLatestPassageMassKg(passages), [passages]);

  const gaugePercent = getMassGaugePercent(cnInfo?.mass_status);
  const gaugeLevel = getMassGaugeLevel(cnInfo?.mass_status);
  const filledSegments = getFilledGaugeSegments(gaugePercent, GAUGE_SEGMENT_COUNT);

  const pageCount = getPageCount(preparedPassages.length, LOG_PAGE_SIZE);
  const pagedPassages = paginateItems(preparedPassages, page, LOG_PAGE_SIZE);
  const paginationLabel = getPaginationLabel(page, LOG_PAGE_SIZE, preparedPassages.length);

  const handleSavePassageMass = useCallback(
    async (mass: number) => {
      if (!editingPassage) {
        return;
      }

      await outCommand({
        type: OutCommand.updatePassageMass,
        data: { id: editingPassage.id, mass },
      });

      setPassages(prev => prev.map(p => (p.id === editingPassage.id ? { ...p, mass } : p)));
      setEditingPassage(null);
    },
    [editingPassage, outCommand],
  );

  const label = (
    <div className="flex justify-between items-center text-xs h-full w-full gap-2 min-w-0">
      <div data-widget-title className="uppercase tracking-wide select-none">
        Connection
      </div>
      {cnInfo && (
        <div className="flex items-center gap-1 min-w-0">
          <SystemView systemId={cnInfo.source} hideRegion showCustomName className="select-none text-center" />
          {isPathfinderTheme && isWormhole && <UnknownWormholeBadge />}
          <span className="pi pi-angle-double-right text-stone-500 text-[12px]" />
          {isPathfinderTheme && isWormhole && <UnknownWormholeBadge />}
          <SystemView systemId={cnInfo.target} hideRegion showCustomName className="select-none text-center" />
        </div>
      )}
    </div>
  );

  return (
    <Widget label={label}>
      {!cnInfo ? (
        <EmptyState isPathfinderTheme={isPathfinderTheme} />
      ) : (
        <div className={classes.ConnectionMassRoot}>
          {isWormhole && (
            <FieldsPanel
              isPathfinderTheme={isPathfinderTheme}
              gaugeLevel={gaugeLevel}
              filledSegments={filledSegments}
              loggedMassKg={loggedMassKg}
              shipMassKg={shipMassKg}
              hasPassages={passages.length > 0}
              lockedAt={info?.locked_at ?? null}
              lockedByName={info?.locked_by_name ?? null}
            />
          )}

          <div className={classes.LogTable}>
            <div className={classes.LogHeader}>
              <span className={classes.ColIndex}>#</span>
              <span className={classes.ColMass}>mass</span>
              <span className={classes.ColLog}>log</span>
            </div>

            <div className={classes.LogBody}>
              {pagedPassages.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-stone-400/80 text-xs select-none">
                  Nobody passed here
                </div>
              ) : (
                pagedPassages.map((passage, idx) => (
                  <LogRow
                    key={passage.id}
                    index={page * LOG_PAGE_SIZE + idx + 1}
                    passage={passage}
                    onEdit={() => setEditingPassage(passage)}
                  />
                ))
              )}
            </div>

            {preparedPassages.length > 0 && (
              <div className={classes.LogFooter}>
                <span>{formatSignedMassTons(loggedMassKg)}</span>
                <div className={classes.PaginationControls}>
                  <button
                    type="button"
                    className={classes.PageButton}
                    disabled={page <= 0}
                    onClick={() => setPage(p => Math.max(0, p - 1))}
                  >
                    ‹
                  </button>
                  <span>{paginationLabel}</span>
                  <button
                    type="button"
                    className={classes.PageButton}
                    disabled={page >= pageCount - 1}
                    onClick={() => setPage(p => Math.min(pageCount - 1, p + 1))}
                  >
                    ›
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <PassageMassDialog
        passage={editingPassage}
        visible={editingPassage != null}
        onHide={() => setEditingPassage(null)}
        onSave={handleSavePassageMass}
      />
    </Widget>
  );
};
