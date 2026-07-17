import { Edge, EdgeMouseHandler } from 'reactflow';
import { useCallback, useRef, useState } from 'react';
import { ContextMenu } from 'primereact/contextmenu';
import { useMapState } from '../../MapProvider.tsx';
import { OutCommand } from '@/hooks/Mapper/types/mapHandlers.ts';
import { ConnectionType, MassState, ShipSizeStatus, SolarSystemConnection, TimeStatus } from '@/hooks/Mapper/types';
import { ctxManager } from '@/hooks/Mapper/utils/contextManager.ts';
import { useMapRootState } from '@/hooks/Mapper/mapRootProvider';
import { AvailableThemes } from '@/hooks/Mapper/mapRootProvider/types.ts';

import { captureConnectionTarget } from './connectionConfirmTarget.ts';
import type { ConnectionConfirm, ConnectionConfirmTarget } from './connectionConfirmTarget.ts';

// Re-export so existing consumers (ContextMenuConnection.tsx, index.ts) keep
// importing the confirm types from this hook module.
export type { ConnectionConfirm, ConnectionConfirmTarget } from './connectionConfirmTarget.ts';

export const useContextMenuConnectionHandlers = () => {
  const contextMenuRef = useRef<ContextMenu | null>(null);
  const { outCommand } = useMapState();
  const {
    storedSettings: { interfaceSettings },
  } = useMapRootState();
  const isPathfinderTheme = interfaceSettings.theme === AvailableThemes.pathfinder;

  const [edge, setEdge] = useState<Edge<SolarSystemConnection>>();
  const [confirm, setConfirm] = useState<ConnectionConfirm | null>(null);

  const ref = useRef({ edge, outCommand, isPathfinderTheme, confirm });
  ref.current = { edge, outCommand, isPathfinderTheme, confirm };

  const handleConnectionContext: EdgeMouseHandler = (ev, edge_) => {
    setEdge(edge_);
    ev.preventDefault();
    ctxManager.next('ctxConn', contextMenuRef.current);
    contextMenuRef.current?.show(ev);
  };

  // Under the pathfinder theme, delete/scope-change go through a confirm dialog;
  // the default theme keeps the original instant-execution behaviour. Either
  // way, the target edge is captured here — at request time — and threaded
  // through explicitly, so a confirm dialog left open across a later
  // right-click on a different edge cannot change what Accept acts on.
  const runOrConfirm = useCallback((action: (target: ConnectionConfirmTarget) => void, message: string) => {
    const target = captureConnectionTarget(ref.current.edge);
    if (!target) {
      return;
    }

    if (ref.current.isPathfinderTheme) {
      setConfirm({ message, action, target });
      return;
    }
    action(target);
  }, []);

  const rawDeleteConnection = useCallback((target: ConnectionConfirmTarget) => {
    const { outCommand } = ref.current;

    outCommand({ type: OutCommand.manualDeleteConnection, data: { source: target.source, target: target.target } });
    setEdge(undefined);
    setConfirm(null);
  }, []);

  const onDeleteConnection = useCallback(
    () => runOrConfirm(rawDeleteConnection, 'Are you sure you want to delete this connection?'),
    [runOrConfirm, rawDeleteConnection],
  );

  const onChangeTimeState = (lifetime: TimeStatus) => {
    if (!edge || !edge.data) {
      return;
    }

    outCommand({
      type: OutCommand.updateConnectionTimeStatus,
      data: {
        source: edge.source,
        target: edge.target,
        value: lifetime,
      },
    });
    setEdge(undefined);
  };

  const rawChangeType = useCallback((type: ConnectionType, target: ConnectionConfirmTarget) => {
    const { outCommand } = ref.current;

    outCommand({
      type: OutCommand.updateConnectionType,
      data: {
        source: target.source,
        target: target.target,
        value: type,
      },
    });
    setConfirm(null);
  }, []);

  const onChangeType = useCallback(
    (type: ConnectionType) =>
      runOrConfirm(target => rawChangeType(type, target), 'Are you sure you want to change the connection scope?'),
    [runOrConfirm, rawChangeType],
  );

  const onChangeMassState = useCallback((status: MassState) => {
    const { edge, outCommand } = ref.current;

    if (!edge) {
      return;
    }

    outCommand({
      type: OutCommand.updateConnectionMassStatus,
      data: {
        source: edge.source,
        target: edge.target,
        value: status,
      },
    });
  }, []);

  const onChangeShipSizeStatus = useCallback((status: ShipSizeStatus) => {
    const { edge, outCommand } = ref.current;

    if (!edge) {
      return;
    }

    outCommand({
      type: OutCommand.updateConnectionShipSizeType,
      data: {
        source: edge.source,
        target: edge.target,
        value: status,
      },
    });

    if (status === ShipSizeStatus.small) {
      outCommand({
        type: OutCommand.updateConnectionMassStatus,
        data: {
          source: edge.source,
          target: edge.target,
          value: MassState.normal,
        },
      });
    }
  }, []);

  const onToggleMassSave = useCallback((locked: boolean) => {
    const { edge, outCommand } = ref.current;

    if (!edge) {
      return;
    }

    outCommand({
      type: OutCommand.updateConnectionLocked,
      data: {
        source: edge.source,
        target: edge.target,
        value: locked,
      },
    });
  }, []);

  // Keep `edge` set on menu close (it is replaced on the next right-click).
  // A pending confirm no longer depends on this for correctness — its target
  // is captured up front in `runOrConfirm` — but other menu-open handlers
  // above still read `ref.current.edge` while the menu is visible.
  const onHide = useCallback(() => {}, []);

  const onConfirmAccept = useCallback(() => {
    const current = ref.current.confirm;
    if (!current) {
      return;
    }
    // Always resolve against the target captured when the confirm was
    // raised (see `runOrConfirm`), not against whatever edge is live now.
    current.action(current.target);
  }, []);

  const onConfirmHide = useCallback(() => setConfirm(null), []);

  return {
    handleConnectionContext,
    edge,

    contextMenuRef,
    onDeleteConnection,
    onChangeTimeState,
    onChangeType,
    onChangeMassState,
    onChangeShipSizeStatus,
    onToggleMassSave,
    onHide,

    confirm,
    onConfirmAccept,
    onConfirmHide,
  };
};
