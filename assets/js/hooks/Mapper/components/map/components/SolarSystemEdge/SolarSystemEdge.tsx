import { useCallback, useEffect, useMemo, useState } from 'react';

import classes from './SolarSystemEdge.module.scss';
import { EdgeLabelRenderer, EdgeProps, getBezierPath, Position, useStore } from 'reactflow';
import { getEdgeParams } from '@/hooks/Mapper/components/map/utils.ts';
import clsx from 'clsx';
import {
  ConnectionInfoOutput,
  ConnectionType,
  MassState,
  OutCommand,
  ShipSizeStatus,
  SolarSystemConnection,
  TimeStatus,
} from '@/hooks/Mapper/types';
import { PrimeIcons } from 'primereact/api';
import { WdTooltipWrapper } from '@/hooks/Mapper/components/ui-kit/WdTooltipWrapper';
import { useMapState } from '@/hooks/Mapper/components/map/MapProvider.tsx';
import { SHIP_SIZES_DESCRIPTION, SHIP_SIZES_NAMES_SHORT } from '@/hooks/Mapper/components/map/constants.ts';
import { formatEolElapsed } from '@/hooks/Mapper/components/map/helpers/eolElapsed.ts';
import { TooltipPosition } from '@/hooks/Mapper/components/ui-kit';

const MAP_TRANSLATES: Record<string, string> = {
  [Position.Top]: 'translate(-48%, 0%)',
  [Position.Bottom]: 'translate(-50%, -100%)',
  [Position.Left]: 'translate(0%, -50%)',
  [Position.Right]: 'translate(-100%, -50%)',
};

const MAP_OFFSETS_TICK: Record<string, { x: number; y: number }> = {
  [Position.Top]: { x: 0, y: 3 },
  [Position.Bottom]: { x: 0, y: -3 },
  [Position.Left]: { x: 3, y: 0 },
  [Position.Right]: { x: -3, y: 0 },
};

const MAP_OFFSETS: Record<string, { x: number; y: number }> = {
  [Position.Top]: { x: 0, y: 0 },
  [Position.Bottom]: { x: 0, y: 0 },
  [Position.Left]: { x: 0, y: 0 },
  [Position.Right]: { x: 0, y: 0 },
};

export const SHIP_SIZES_COLORS = {
  [ShipSizeStatus.small]: 'bg-indigo-400',
  [ShipSizeStatus.medium]: 'bg-cyan-500',
  [ShipSizeStatus.large]: '',
  [ShipSizeStatus.freight]: 'bg-lime-400',
  [ShipSizeStatus.capital]: 'bg-red-400',
};

export const SolarSystemEdge = ({ id, source, target, markerEnd, style, data }: EdgeProps<SolarSystemConnection>) => {
  const sourceNode = useStore(useCallback(store => store.nodeInternals.get(source), [source]));
  const targetNode = useStore(useCallback(store => store.nodeInternals.get(target), [target]));
  const isWormhole = data?.type === ConnectionType.wormhole;
  const isGate = data?.type === ConnectionType.gate;
  const isBridge = data?.type === ConnectionType.bridge;

  const {
    data: { isThickConnections, eolHoverActive },
    outCommand,
  } = useMapState();

  const [hovered, setHovered] = useState(false);

  // EOL connections are those marked with the 1h/EOL time status (backend
  // @connection_time_status_eol = 1). When the overlay strip's hourglass is
  // hovered (P5-7), fetch the EOL mark time for each EOL connection in parallel
  // (one getConnectionInfo per edge) and render an elapsed-time badge.
  const isEol = data?.type === ConnectionType.wormhole && data?.time_status === TimeStatus._1h;
  const connSource = data?.source;
  const connTarget = data?.target;
  const [eolMarkedAt, setEolMarkedAt] = useState<string | null>(null);

  useEffect(() => {
    if (!eolHoverActive || !isEol || !connSource || !connTarget) {
      setEolMarkedAt(null);
      return;
    }

    let cancelled = false;
    outCommand<ConnectionInfoOutput>({
      type: OutCommand.getConnectionInfo,
      data: { from: connSource, to: connTarget },
    })
      .then(result => {
        if (!cancelled) {
          setEolMarkedAt(result?.marl_eol_time ?? null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setEolMarkedAt(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [eolHoverActive, isEol, connSource, connTarget, outCommand]);

  const [path, labelX, labelY, sx, sy, tx, ty, sourcePos, targetPos] = useMemo(() => {
    const { sx, sy, tx, ty, sourcePos, targetPos } = getEdgeParams(sourceNode!, targetNode!);

    const offset = isThickConnections ? MAP_OFFSETS_TICK[targetPos] : MAP_OFFSETS[targetPos];

    const [edgePath, labelX, labelY] = getBezierPath({
      sourceX: sx - offset.x,
      sourceY: sy - offset.y,
      sourcePosition: sourcePos,
      targetPosition: targetPos,
      targetX: tx + offset.x,
      targetY: ty + offset.y,
    });

    return [edgePath, labelX, labelY, sx, sy, tx, ty, sourcePos, targetPos];
  }, [isThickConnections, sourceNode, targetNode]);

  if (!sourceNode || !targetNode || !data) {
    return null;
  }

  return (
    <>
      <path
        id={`back_${id}`}
        className={clsx(classes.EdgePathBack, {
          [classes.Tick]: isThickConnections,
          [classes.time1]: isWormhole && data.time_status === TimeStatus._1h,
          [classes.time4]: isWormhole && data.time_status === TimeStatus._4h,
          [classes.Hovered]: hovered,
          [classes.Gate]: isGate,
          [classes.Bridge]: isBridge,
        })}
        d={path}
        markerEnd={markerEnd}
        style={style}
      />
      <path
        id={`front_${id}`}
        className={clsx(classes.EdgePathFront, {
          [classes.Tick]: isThickConnections,
          [classes.Hovered]: hovered,
          [classes.MassVerge]: isWormhole && data.mass_status === MassState.verge,
          [classes.MassHalf]: isWormhole && data.mass_status === MassState.half,
          [classes.Frigate]: isWormhole && data.ship_size_type === ShipSizeStatus.small,
          [classes.Gate]: isGate,
          [classes.Bridge]: isBridge,
        })}
        d={path}
        markerEnd={markerEnd}
        style={style}
      />
      <path
        id={id}
        className={classes.ClickPath}
        d={path}
        markerEnd={markerEnd}
        style={style}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      />

      <EdgeLabelRenderer>
        {eolHoverActive && isEol && eolMarkedAt && (
          <div
            className="absolute nodrag pointer-events-none flex items-center gap-1 whitespace-nowrap rounded border border-amber-500/40 bg-neutral-900/90 px-1 py-0.5 text-[10px] font-medium leading-none text-amber-200"
            style={{ transform: `translate(-50%, -140%) translate(${labelX}px,${labelY}px)` }}
          >
            <i className="pi pi-hourglass text-[10px]" />
            {formatEolElapsed(eolMarkedAt)}
          </div>
        )}
        <div
          className={clsx(
            classes.Handle,
            { [classes.Tick]: isThickConnections, [classes.Right]: Position.Right === sourcePos },
            'react-flow__handle absolute nodrag pointer-events-none',
          )}
          style={{ transform: `${MAP_TRANSLATES[sourcePos]} translate(${sx}px,${sy}px)` }}
        />
        <div
          className={clsx(
            classes.Handle,
            { [classes.Tick]: isThickConnections },
            'react-flow__handle absolute nodrag pointer-events-none',
          )}
          style={{ transform: `${MAP_TRANSLATES[targetPos]} translate(${tx}px,${ty}px)` }}
        />

        <div
          className="absolute flex items-center gap-1 pointer-events-none"
          style={{
            transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
          }}
        >
          {isWormhole && data.locked && (
            <WdTooltipWrapper
              content="Save mass"
              className={clsx(
                classes.LinkLabel,
                'pointer-events-auto bg-amber-300 rounded opacity-100 cursor-auto text-neutral-900',
              )}
            >
              <span className={clsx(PrimeIcons.LOCK, classes.icon)} />
            </WdTooltipWrapper>
          )}

          {isBridge && (
            <WdTooltipWrapper
              content="Ansiblex Jump Bridge"
              position={TooltipPosition.top}
              className={clsx(
                classes.LinkLabel,
                'pointer-events-auto bg-lime-300 rounded opacity-100 cursor-auto text-neutral-900',
              )}
            >
              B
            </WdTooltipWrapper>
          )}

          {isWormhole && data.ship_size_type !== ShipSizeStatus.large && (
            <WdTooltipWrapper
              content={SHIP_SIZES_DESCRIPTION[data.ship_size_type]}
              className={clsx(
                classes.LinkLabel,
                'pointer-events-auto rounded opacity-100 cursor-auto text-neutral-900 font-bold',
                SHIP_SIZES_COLORS[data.ship_size_type],
              )}
            >
              {SHIP_SIZES_NAMES_SHORT[data.ship_size_type]}
            </WdTooltipWrapper>
          )}
        </div>
      </EdgeLabelRenderer>
    </>
  );
};
