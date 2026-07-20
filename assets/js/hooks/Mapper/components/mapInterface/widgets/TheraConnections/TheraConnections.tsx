import clsx from 'clsx';
import { useCallback, useMemo } from 'react';
import { PrimeIcons } from 'primereact/api';

import { Widget } from '@/hooks/Mapper/components/mapInterface/components';
import { LayoutEventBlocker, TooltipPosition, WdImgButton } from '@/hooks/Mapper/components/ui-kit';
import { SECURITY_FOREGROUND_CLASSES } from '@/hooks/Mapper/components/map/constants.ts';
import { getSystemClassStyles } from '@/hooks/Mapper/components/map/helpers';
import { useMapRootState } from '@/hooks/Mapper/mapRootProvider';
import { useMapCheckPermissions } from '@/hooks/Mapper/mapRootProvider/hooks/api';
import { emitMapEvent } from '@/hooks/Mapper/events';
import { Commands, OutCommand } from '@/hooks/Mapper/types';
import { UserPermission } from '@/hooks/Mapper/types/permissions.ts';

import { sortTheraRows, TheraRow, toTheraRow } from './helpers';
import { useTheraConnections } from './hooks/useTheraConnections.ts';
import { TheraConnectionsResponse } from './types.ts';

const EVE_SCOUT_URL = 'https://www.eve-scout.com';

// The backend cache does not retain the real UI's connection signature code
// or exact remaining hours, so this table only renders cached values.
const GRID_COLS = 'grid grid-cols-[34px_minmax(0,4fr)_minmax(0,3fr)_40px_44px_44px] gap-x-2 px-2';

type TheraConnectionsContentProps = {
  data: TheraConnectionsResponse | null;
  loading: boolean;
  error: string | null;
};

const TheraConnectionsContent = ({ data, loading, error }: TheraConnectionsContentProps) => {
  const {
    data: { systems },
    outCommand,
  } = useMapRootState();
  const canAddSystem = useMapCheckPermissions([UserPermission.ADD_SYSTEM]);

  const rows = useMemo(() => sortTheraRows((data?.connections ?? []).map(toTheraRow)), [data?.connections]);

  const onMapIds = useMemo(() => new Set(systems.map(x => x.id)), [systems]);

  const theraSystemId = data?.thera_solar_system_id ?? null;
  const showAddTheraCta = canAddSystem && theraSystemId != null && !onMapIds.has(theraSystemId);

  const handleAddThera = useCallback(async () => {
    if (!canAddSystem || !theraSystemId) {
      return;
    }

    await outCommand({
      type: OutCommand.manualAddSystem,
      data: { solar_system_id: parseInt(theraSystemId) },
    });

    // Same deferred-centering approach as useContextMenuSystemInfoHandlers.onAddSystem.
    setTimeout(() => emitMapEvent({ name: Commands.centerSystem, data: theraSystemId }), 200);
  }, [canAddSystem, outCommand, theraSystemId]);

  const handleRowClick = useCallback(
    (row: TheraRow) => {
      if (!onMapIds.has(row.id)) {
        return;
      }

      emitMapEvent({ name: Commands.centerSystem, data: row.id });
    },
    [onMapIds],
  );

  return (
    <div className="flex flex-col h-full text-xs">
      {showAddTheraCta && (
        <button
          type="button"
          className={clsx(
            'w-full text-left px-2 py-1 select-none',
            'text-sky-400 hover:text-sky-200 transition duration-300',
            'border-b border-stone-700/50',
          )}
          onClick={handleAddThera}
        >
          + Thera not found on map. Click here to add
        </button>
      )}

      <div className="px-2 py-0.5 text-[11px] text-stone-500 select-none border-b border-stone-700/50">
        source: eve-scout
      </div>

      {error != null && (
        <div className="px-2 py-1 text-red-400 border-b border-stone-700/50" role="alert">
          Unable to refresh Thera connections. {error}
        </div>
      )}

      {loading && data == null ? (
        <div className="flex-1 flex justify-center items-center select-none text-stone-400/80">
          Loading Thera connections...
        </div>
      ) : rows.length === 0 ? (
        error == null && (
          <div className="flex-1 flex justify-center items-center select-none text-stone-400/80">
            No Thera connections
          </div>
        )
      ) : (
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          <div className={clsx(GRID_COLS, 'py-0.5 text-[10px] uppercase text-stone-500 select-none sticky top-0')}>
            <div>sec</div>
            <div>system</div>
            <div>region</div>
            <div>size</div>
            <div>type</div>
            <div>life</div>
          </div>

          {rows.map((row, idx) => {
            const isOnMap = onMapIds.has(row.id);

            return (
              <div
                key={`${row.id}-${idx}`}
                className={clsx(GRID_COLS, 'py-0.5 select-none', {
                  'cursor-pointer hover:bg-stone-800/40 transition duration-200': isOnMap,
                })}
                title={isOnMap ? 'Click to center on map' : undefined}
                onClick={() => handleRowClick(row)}
              >
                <div className={clsx(row.security != null && SECURITY_FOREGROUND_CLASSES[row.security])}>
                  {row.security ?? ''}
                </div>
                <div className="text-stone-200 overflow-hidden text-ellipsis whitespace-nowrap">{row.systemName}</div>
                <div className="text-stone-400 overflow-hidden text-ellipsis whitespace-nowrap">{row.regionName}</div>
                <div className="text-stone-400">{row.shipSize}</div>
                <div
                  className={clsx(
                    'inline-flex w-fit items-center rounded border px-1 leading-4',
                    row.systemClass != null &&
                      row.security != null &&
                      getSystemClassStyles({ systemClass: row.systemClass, security: row.security }),
                  )}
                >
                  {row.classTitle ?? ''}
                </div>
                <div className={row.lifetime?.critical ? 'text-orange-400' : 'text-stone-400'}>
                  {row.lifetime?.label ?? ''}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const TheraConnections = () => {
  const { data, loading, error, refresh } = useTheraConnections();

  return (
    <Widget
      label={
        <div className="flex justify-between items-center text-xs w-full">
          <div data-widget-title className="select-none text-stone-400">
            Thera Connections
          </div>

          <LayoutEventBlocker className="flex items-center gap-2">
            <a
              href={EVE_SCOUT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-stone-400 hover:text-stone-200 transition duration-300"
              title="Open EVE-Scout"
            >
              <i className={clsx(PrimeIcons.EXTERNAL_LINK, 'text-xs')} />
            </a>

            <WdImgButton
              className={PrimeIcons.REFRESH}
              onClick={refresh}
              tooltip={{ content: 'Refresh connections', position: TooltipPosition.top }}
            />
          </LayoutEventBlocker>
        </div>
      }
    >
      <TheraConnectionsContent data={data} loading={loading} error={error} />
    </Widget>
  );
};
