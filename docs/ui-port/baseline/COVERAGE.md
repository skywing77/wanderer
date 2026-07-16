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
| Docked panel grid | Applied | [P3-5 verification](../notes/P3-5-phase3-verification.md) | Pathfinder-only dock mode (auto-default on first Pathfinder selection): map above, 9-panel grid below, resizable divider, collapse and layout persistence, floating mode still available via the "Pathfinder panels" setting. Default theme keeps floating windows only. |
| Widget content reskins (9 panels) | Applied | [P4-7 verification](../notes/P4-7-phase4-verification.md) | Pathfinder-scoped skins for Info, Signatures, Routes/Routes By/User Routes, Local, Structures, Kills, Comments — striped signature table with group colors, security-colored route dot chains, pinned static-info block, uppercase teal titlebars. Default skins unchanged. |
| Context menus (system / connection / canvas) | Merged - runtime pending | [Wave 3 audit](../notes/WAVE3-VERIFICATION.md) | P5-2/P5-3 pathfinder regrouping with confirm dialogs for destructive connection actions and Select All/Deselect on the canvas menu; Default menu item order proven byte-identical by diff. Live click-through blocked on login (audit §7). |
| System status colors | Merged - runtime pending | [Mapping note](../notes/P5-4-status-mapping.md) / [audit](../notes/WAVE3-VERIFICATION.md) | All 7 wanderer statuses dressed in `--pf-status-*` families on node borders and menu circles; `updateSystemStatus` payload untouched; TS table locked by `pfStatusMapping.test.ts`. Visual/F5 checks blocked on login. |
| Dialog skins + overlay portal (ESC fix) | Merged - runtime pending | [Wave 3 audit](../notes/WAVE3-VERIFICATION.md) §5 | P5-5 skins fully scoped under `.pathfinder-theme`; ESC root cause (appendTo inside the LiveView subtree) fixed by portaling to a `document.body`-level overlay root — resolved-in-code, real-browser ESC re-test pending. |
| Map overlay strip | Merged - runtime pending | [P5-6 note](../notes/P5-6-overlay-notes.md) / [audit](../notes/WAVE3-VERIFICATION.md) | Pathfinder-only strip; three canvas toggles persist per map via `interfaceSettings`, collapse persists globally via a standalone key. Toggle/F5/map-switch runtime checks blocked on login. |
| EOL hover badges | Merged - runtime pending | [Wave 3 audit](../notes/WAVE3-VERIFICATION.md) | P5-7 hourglass-hover elapsed badges fed by `getConnectionInfo`'s `marl_eol_time`; lazy per-edge fetch only while hovering; `eolElapsed` helpers unit-tested. Needs a real EOL connection to verify live. |
| Routes security strip (P4-8) | Merged - runtime pending | [P4-8 note](../notes/P4-8-routes-strip.md) / [audit §9](../notes/WAVE3-VERIFICATION.md) | Pathfinder-only continuous square-segment strip (one security-colored tile per jump), average-security column computed from existing per-hop data, red `Not Found` state. Default keeps dots/3-column grid. 11 new Jest cases. |
| Signatures / Kills refinements (P4-9) | Merged - runtime pending | [P4-9 note](../notes/P4-9-signatures-kills.md) / [audit §9](../notes/WAVE3-VERIFICATION.md) | Pathfinder-only scan-progress gauge, `Show [All]` quick filter, `Leads to` column, Updated-column freshness color, Kills full-width green empty bar. No event-contract change; probe-strength percentage excluded (no data source). 19 new Jest cases. |

Phase 1 extended the earlier map-surface treatment to the application
background, widget frames, and PrimeReact dialog controls. Phase 2 (P2-2..P2-6)
added the map tabs, restructured the Topbar into the two-row pathfinder header,
and relocated the RightBar actions into the header menu. Wave 2 (Phase 3 dock
mode + Phase 4 widget reskins) completed the panel system — evidence lives in
the notes linked above (runtime screenshots were verified live in the
orchestrator sessions and not archived; see the P3-5 note for why).

Wave 3 (P5-2..P5-7 merged at `bec26e40`; P4-8/P4-9 merged at `9089e2b1`)
added the context-menu restructure, status colors, dialog polish, overlay
strip, EOL badges, and the Routes/Signatures/Kills refinements. These rows
say "Merged - runtime pending" deliberately: static and unit gates pass on
the integrated HEAD, but the in-browser acceptance checklist is blocked on an
EVE SSO login — see [WAVE3-VERIFICATION.md](../notes/WAVE3-VERIFICATION.md)
§7/§9 for exactly what remains and what unblocks it.
