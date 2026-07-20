// Pure confirm-target capture logic for the connection context menu.
// Kept free of runtime imports (types only) so it can be unit-tested without
// dragging in reactflow/primereact/provider chains (see D1 in
// docs/ui-port/notes/WAVE3-VERIFICATION.md §3).
import type { Edge } from 'reactflow';
import type { SolarSystemConnection } from '@/hooks/Mapper/types';

// Minimal, immutable snapshot of the edge a confirm dialog was raised for
// (id/source/target only — enough to address the connection unambiguously).
export type ConnectionConfirmTarget = Pick<Edge<SolarSystemConnection>, 'id' | 'source' | 'target'>;

// Deferred confirmation (pathfinder theme only) for destructive/scope actions.
// `target` is captured once, when the confirm is raised, so Accept always
// acts on the edge the user actually requested — never on whatever edge
// happens to be live by the time Accept is clicked.
export type ConnectionConfirm = {
  message: string;
  action: (target: ConnectionConfirmTarget) => void;
  target: ConnectionConfirmTarget;
};

// Pure: snapshot the fields needed to target a connection mutation. Kept as
// a plain object copy (not a reference into `edge`) so later reassignment of
// the source edge (e.g. right-clicking a different connection) cannot alter
// an already-captured target.
export const captureConnectionTarget = (
  edge: Edge<SolarSystemConnection> | undefined,
): ConnectionConfirmTarget | undefined => {
  if (!edge) {
    return undefined;
  }
  return { id: edge.id, source: edge.source, target: edge.target };
};
