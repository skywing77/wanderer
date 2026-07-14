# Pathfinder Theme Coverage

This assessment compares the Phase 0 Default baseline with the same 1920x1080
scene after Phase 1 in
[`progress/phase1/`](../progress/phase1/full-layout.png). Systems, connections,
selection, zoom, and widget geometry are unchanged; only Theme differs.

| Surface | Verdict | Evidence | Assessment |
| --- | --- | --- | --- |
| Application background and panels | Applied | [Phase 1 layout](../progress/phase1/full-layout.png) | The Pathfinder-scoped dark background, base text color, and panel surface are active. |
| Map background | Applied | [Default](default/map-canvas.png) / [Phase 1](../progress/phase1/map-canvas.png) | Pathfinder replaces the fine dotted field with the large square grid. |
| Solar-system nodes | Applied | [Phase 1 map](../progress/phase1/map-canvas.png) | The Pathfinder node renderer and selected-node treatment are active for Jita, Amarr, and Thera. |
| Connections | Applied | [Phase 1 map](../progress/phase1/map-canvas.png) | Both curved Jita-Amarr and vertical Amarr-Thera edges render on the Pathfinder canvas. |
| Info and Signatures | Applied | [Info](../progress/phase1/widget-info.png) / [Signatures](../progress/phase1/widget-signatures.png) | Both windows use the compact Pathfinder titlebar, border, and dark panel treatment. |
| Local and Routes | Applied | [Local](../progress/phase1/widget-local.png) / [Routes](../progress/phase1/widget-routes.png) | Both windows use the Pathfinder frame while preserving their existing content and empty states. |
| Map settings dialog | Applied | [Default](default/map-settings-dialog.png) / [Phase 1](../progress/phase1/map-settings-dialog.png) | The dialog shell, header, border, inputs, buttons, dropdown, and related overlays use the scoped Pathfinder skin. |
| Topbar and RightBar | Applied | [P2-4 note](../notes/P2-4-topbar-inventory.md) / [P2-5 note](../notes/P2-5-rightbar-inventory.md) / [P2-6 verification](../notes/P2-6-phase2-verification.md) | Pathfinder-only two-row header (actions row + map-tabs row) with the header hamburger menu hosting every former RightBar/MapContextMenu action; RightBar is not rendered in the pathfinder theme. Default keeps the original single-row nav and RightBar unchanged. |

Phase 1 extended the earlier map-surface treatment to the application
background, widget frames, and PrimeReact dialog controls. Phase 2 (P2-2..P2-6)
added the map tabs, restructured the Topbar into the two-row pathfinder header,
and relocated the RightBar actions into the header menu — evidence lives in the
Phase 2 notes linked above (runtime screenshots were verified in the
orchestrator session and not archived).
