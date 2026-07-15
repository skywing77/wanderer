import { Edge, EdgeMouseHandler } from 'reactflow';
import { useCallback, useRef, useState } from 'react';
import { ContextMenu } from 'primereact/contextmenu';
import { useMapState } from '../../MapProvider.tsx';
import { OutCommand } from '@/hooks/Mapper/types/mapHandlers.ts';
import { ConnectionType, MassState, ShipSizeStatus, SolarSystemConnection, TimeStatus } from '@/hooks/Mapper/types';
import { ctxManager } from '@/hooks/Mapper/utils/contextManager.ts';
import { useMapRootState } from '@/hooks/Mapper/mapRootProvider';
import { AvailableThemes } from '@/hooks/Mapper/mapRootProvider/types.ts';

// Deferred confirmation (pathfinder theme only) for destructive/scope actions.
export type ConnectionConfirm = { message: string; action: () => void };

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
  // the default theme keeps the original instant-execution behaviour.
  const runOrConfirm = useCallback((action: () => void, message: string) => {
    if (ref.current.isPathfinderTheme) {
      setConfirm({ message, action });
      return;
    }
    action();
  }, []);

  const rawDeleteConnection = useCallback(() => {
    const { edge, outCommand } = ref.current;
    if (!edge) {
      return;
    }

    outCommand({ type: OutCommand.manualDeleteConnection, data: { source: edge.source, target: edge.target } });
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

  const rawChangeType = useCallback((type: ConnectionType) => {
    const { edge, outCommand } = ref.current;

    if (!edge) {
      return;
    }

    outCommand({
      type: OutCommand.updateConnectionType,
      data: {
        source: edge.source,
        target: edge.target,
        value: type,
      },
    });
    setConfirm(null);
  }, []);

  const onChangeType = useCallback(
    (type: ConnectionType) =>
      runOrConfirm(() => rawChangeType(type), 'Are you sure you want to change the connection scope?'),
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

  // Keep `edge` set on menu close so a pending confirm dialog can still resolve
  // after the menu unmounts; it is replaced on the next right-click.
  const onHide = useCallback(() => {}, []);

  const onConfirmAccept = useCallback(() => {
    ref.current.confirm?.action();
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
