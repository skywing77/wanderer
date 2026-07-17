import type { Edge } from 'reactflow';
import type { SolarSystemConnection } from '@/hooks/Mapper/types';
import { captureConnectionTarget } from './connectionConfirmTarget';

// D1 fix (Wave 3 audit, WAVE3-VERIFICATION.md §3): the connection confirm
// dialog used to act on `ref.current.edge` re-read at Accept time, so a
// right-click on a different edge while the dialog was open could redirect
// the confirmed action onto the wrong connection. `captureConnectionTarget`
// is the pure snapshot step that fixes this — it must be a value copy, not a
// live reference, so it survives the source edge being reassigned.
describe('captureConnectionTarget (P5-3 confirm-target capture)', () => {
  const edgeA = { id: 'edgeA', source: 'sysA1', target: 'sysA2' } as Edge<SolarSystemConnection>;
  const edgeB = { id: 'edgeB', source: 'sysB1', target: 'sysB2' } as Edge<SolarSystemConnection>;

  it('returns undefined when there is no active edge', () => {
    expect(captureConnectionTarget(undefined)).toBeUndefined();
  });

  it('captures only id/source/target from the edge', () => {
    const edge = {
      id: 'e1',
      source: 's1',
      target: 't1',
      data: { type: 'wormhole' },
    } as unknown as Edge<SolarSystemConnection>;

    expect(captureConnectionTarget(edge)).toEqual({ id: 'e1', source: 's1', target: 't1' });
  });

  it('reproduces the D1 repro path: a capture taken for edge A is unaffected by the ref later moving to edge B', () => {
    // Mirrors the hook's `ref.current.edge`: a mutable box that is reassigned
    // on every right-click (`handleConnectionContext` -> `setEdge`).
    const ref = { current: { edge: edgeA as Edge<SolarSystemConnection> | undefined } };

    // User right-clicks edge A and chooses Disconnect/scope-change -> the
    // confirm dialog opens and captures a target *now*.
    const captured = captureConnectionTarget(ref.current.edge);

    // While the confirm dialog is still showing, the user right-clicks a
    // different edge, B, which reassigns the live ref.
    ref.current.edge = edgeB;

    // The previously captured target must still describe edge A, not
    // whatever the ref points to when Accept is eventually clicked.
    expect(captured).toEqual({ id: 'edgeA', source: 'sysA1', target: 'sysA2' });
    expect(ref.current.edge).toBe(edgeB);
  });

  it('is robust against in-place mutation of the source edge object', () => {
    const edge = { id: 'live', source: 'src-1', target: 'tgt-1' } as Edge<SolarSystemConnection>;
    const captured = captureConnectionTarget(edge);

    edge.source = 'src-2';
    edge.target = 'tgt-2';

    expect(captured).toEqual({ id: 'live', source: 'src-1', target: 'tgt-1' });
  });
});
