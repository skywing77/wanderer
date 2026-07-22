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
| Context menus (system / connection / canvas) | Applied - runtime verified | [Wave 3 audit](../notes/WAVE3-VERIFICATION.md) | P5-2/P5-3 pathfinder regrouping with confirm dialogs for destructive connection actions and Select All/Deselect on the canvas menu; Default menu item order proven byte-identical by diff. Live click-through, 7-status round-trip/F5, confirm Cancel/Accept, Select All/Deselect and two-session broadcast verified 2026-07-16 (audit §11). |
| System status colors | Applied - runtime verified | [Mapping note](../notes/P5-4-status-mapping.md) / [audit](../notes/WAVE3-VERIFICATION.md) | All 7 wanderer statuses dressed in `--pf-status-*` families on node borders and menu circles; `updateSystemStatus` payload untouched; TS table locked by `pfStatusMapping.test.ts`. Node-border computed colors, F5 persistence and unchanged numeric-enum payload verified live (audit §11). |
| Dialog skins + overlay portal (ESC fix) | Applied - runtime verified | [Wave 3 audit](../notes/WAVE3-VERIFICATION.md) §5 | P5-5 skins fully scoped under `.pathfinder-theme`; ESC root cause (appendTo inside the LiveView subtree) fixed by portaling to a `document.body`-level overlay root — ESC close, single body-level overlay root and orphan-free theme round-trips verified live (audit §10.2/§11). |
| Map overlay strip | Applied - runtime verified | [P5-6 note](../notes/P5-6-overlay-notes.md) / [audit](../notes/WAVE3-VERIFICATION.md) | Pathfinder-only strip; three canvas toggles persist per map via `interfaceSettings`, collapse persists globally via a standalone key. Toggles, per-map storage, F5 visual restore and global collapse key verified live (audit §11). |
| EOL hover badges | Applied - runtime verified | [Wave 3 audit](../notes/WAVE3-VERIFICATION.md) | P5-7 hourglass-hover elapsed badges fed by `getConnectionInfo`'s `marl_eol_time`; lazy per-edge fetch only while hovering; `eolElapsed` helpers unit-tested. Verified live against a real 1H/EOL connection (hover badge with actual elapsed time; audit §11). |
| Routes security strip (P4-8) | Applied - runtime verified | [P4-8 note](../notes/P4-8-routes-strip.md) / [audit §9](../notes/WAVE3-VERIFICATION.md) | Pathfinder-only continuous square-segment strip (one security-colored tile per jump), average-security column computed from existing per-hop data, red `Not Found` state. Default keeps dots/3-column grid. 11 new Jest cases; strip/jump-count/avg-sec/Not Found and Default preservation verified live (audit §11). |
| Signatures / Kills refinements (P4-9) | Applied - runtime verified | [P4-9 note](../notes/P4-9-signatures-kills.md) / [audit §9](../notes/WAVE3-VERIFICATION.md) | Pathfinder-only scan-progress gauge, `Show [All]` quick filter, `Leads to` column, Updated-column freshness color, Kills full-width green empty bar. No event-contract change; probe-strength percentage excluded (no data source). 19 new Jest cases; gauge/filter/leads-to/kills-bar and Default preservation verified live (audit §11). |
| Connection Mass widget (P6-1) | Applied - partial runtime verified | [P6-7 verification](../notes/P6-7-phase6-verification.md) | Existing passage and connection-info contracts are reused for a hidden-by-default panel. Empty and selected-connection states, mass fields, dock/floating, toggles, Default round-trip, and F5 were verified live. A real passage update and manual passage-mass correction remain blocked by missing passage data. |
| Thera Connections widget (P6-2..P6-4) | Applied - partial runtime verified | [P6-7 verification](../notes/P6-7-phase6-verification.md) | Live EVE-Scout rows, the allowed `ADD_SYSTEM` CTA, manual refresh, existing-system centering, dock/floating, toggles, and F5 were verified. Exact five-minute polling timing and restricted-account denial still lack runtime evidence. |
| System Activity graph (P6-5/P6-6) | Applied - partial runtime verified | [P6-5 research](../notes/P6-5-activity-research.md) / [P6-7 verification](../notes/P6-7-phase6-verification.md) | Hidden-by-default dependency-free SVG panel over lazy CCP public one-hour jumps/kills snapshots. No-selection and valid zero states plus live highsec/nullsec switching, four-bar rendering, both window modes, and F5 were verified. Cross-map switching is blocked because only one map is accessible. |
| Pathfinder header TQ status (P6-8) | Applied - partial runtime verified | [P6-7 verification](../notes/P6-7-phase6-verification.md) | Pathfinder-only `TQ` indicator reads the existing server-status tracker cache and adds no ESI request. Live online state, public player count, green status dot, F5, and Default absence passed; a real offline state was unavailable. |
| Pathfinder keyboard shortcuts (P7-1) | Applied - partial runtime verified | [P7-1 verification](../notes/P7-1-phase7-shortcuts-verification.md) | Pathfinder-only guarded shortcuts and a keyboard-help dialog are integrated. Search, help, add-system entry, Default-theme absence, and F5 restoration passed live; destructive delete, multi-map switching, fullscreen API, and strict F5 console-zero remain blocked. |
| Pathfinder ToastProvider skin (P7-2) | Applied - partial runtime verified | [P7-2 verification](../notes/P7-2-toast-verification.md) | The shared top-right ToastProvider gains a Pathfinder-only dark card and green/red/blue/orange severity borders while Default keeps its existing classes. Live success styling, top-right placement, Default round-trip and clean console passed; safe info and restricted-permission error paths remain blocked. |
| Pathfinder system deep links (P7-3) | Applied - runtime verified | [P7-3 verification](../notes/P7-3-deep-link-verification.md) | Pathfinder-only single-system URL sync uses LiveView replace patches, validates current-map membership and restores only browser-pop navigation. URL copy/new-tab restore, browser back, Default boundary and clean-console paths passed live; cross-map runtime remains unavailable. |

Phase 1 extended the earlier map-surface treatment to the application
background, widget frames, and PrimeReact dialog controls. Phase 2 (P2-2..P2-6)
added the map tabs, restructured the Topbar into the two-row pathfinder header,
and relocated the RightBar actions into the header menu. Wave 2 (Phase 3 dock
mode + Phase 4 widget reskins) completed the panel system — evidence lives in
the notes linked above (runtime screenshots were verified live in the
orchestrator sessions and not archived; see the P3-5 note for why).

Wave 3 (P5-2..P5-7 merged at `bec26e40`; P4-8/P4-9 merged at `9089e2b1`)
added the context-menu restructure, status colors, dialog polish, overlay
strip, EOL badges, and the Routes/Signatures/Kills refinements. Static and unit gates
pass on the integrated HEAD, and the in-browser acceptance checklist was
executed on 2026-07-16 in a logged-in session — every exercisable item is
runtime-verified (see [WAVE3-VERIFICATION.md](../notes/WAVE3-VERIFICATION.md)
§10/§11). Remaining narrow gaps (restricted-permission account, nullsec
scope-change confirm, hardware-keyboard ESC sweep) are listed in §11.4.

Wave 4 code is integrated through `c079c3c3`: P6-4/P6-5/P6-6/P6-8 plus the
P6-9 feasibility note. Frontend comparison gates remain at tsc 93 and eslint
269 with no new findings; Vite, 125 Jest tests, the normal Elixir compile, and
21 focused ExUnit tests pass. After EVE SSO login, the exercisable Mass, Thera,
Activity, TQ, toggle, dock/floating, Default, F5, and error-zero paths were
verified live on 2026-07-20. Remaining blockers are a real passage/manual mass
correction, exact five-minute polling observation, live TQ offline state,
cross-map switching, restricted permission, and a second session; see
[P6-7-phase6-verification.md](../notes/P6-7-phase6-verification.md). P6-9
research found that the full reference breadcrumb lacks an authoritative
frontend read source and was intentionally not implemented.

Wave 5 is integrated through P7-3 `a6bc6981`. Final frontend comparison gates
remain at tsc 93 and eslint 269 with no new findings; Vite transforms 1,897
modules and all 162 Jest tests pass. P7-2 success/Default toast runtime and
P7-3 URL copy/new-tab/browser-back/Default paths passed in authenticated clean
tabs. The normal Elixir compile and four P7-3 ExUnit tests pass; repository-wide
warnings-as-errors and 13 pre-existing ExUnit failures remain known baselines.
The full acceptance classification, privacy-driven screenshot omission, merge
guide and deferred manual checks are in [`FINAL.md`](../FINAL.md).
