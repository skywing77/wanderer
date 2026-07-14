# P3-5 Phase 3 Verification (dock mode)

Runtime verification of P3-1..P3-4 (`049b3686`..`59ffe853`, merged at `8f57f020`),
performed in the orchestrator session on 2026-07-14 against the 4-container dev
stack. Static gates (V1/V2) re-ran clean the same day: tsc 93 pre-existing / 0
new, eslint 0 new, vite dev build ok, jest 33/33.

## Environment

- devcontainer stack extended to production parity (`3c0cbdc4`): wanderer, db,
  **eve-route-builder**, **wanderer-kills** — mirrors
  wanderer-industries/community-edition. Kills WebSocket connected at boot.
- Browser: embedded pane, viewport 1345x1278, fresh profile (empty
  localStorage), EVE SSO login performed by the user.

## Blocker resolution (was handoff §4)

The `Routes By` LiveView crash loop is **resolved by configuration, zero code
change**:

- Root cause confirmed: with `CUSTOM_ROUTE_BASE_URL` unset,
  `RouteBuilderClient.find_closest/1` builds the schemeless URL
  `"/route/findClosest"`; `Req.post` raises `ArgumentError` while building the
  request, so neither the client's `{:error, _}` branch nor
  `RoutesBy.find/5`'s empty-result fallback is ever reached; the raise kills
  the linked `Task.async` (spawned in `map_routes_event_handler.ex`) and takes
  the LiveView down with it (~2s reconnect loop).
- Upstream comparison: `map_routes.ex:260` guards the same optional service
  (`custom_route_service_configured?`, "The custom router is optional"
  comment) and falls back to ESI; `routes_by.ex` lacks that guard — an
  upstream bug. Not patched locally per the no-backend-changes decision;
  candidate for an upstream issue/PR.
- Resolution: run the official `eve-route-builder` container and point
  `CUSTOM_ROUTE_BASE_URL` at it (community-edition parity). With the service
  up, Routes By returns real routes (verified: Jita origin → Amarr 2j,
  Hirtamon 3j, Ylandoki 4j, ... with security-colored jump chains).
- The misdiagnosis commit `16a64a52` (WRoutesUser event-listener removal) was
  dropped from history before push and the file restored.

## Verified (live)

| Item | Result |
| --- | --- |
| P3-1 windowsMode setting | First-time Pathfinder selection auto-entered dock mode; "Pathfinder panels" dropdown appears only in pathfinder theme (hidden under Default) |
| P3-1 empty-localStorage first load | Fresh browser profile loaded with defaults, no crash (exercised twice this session) |
| P3-2 dock container | Map above / panel grid below; divider drag resizes; ratio survives F5 |
| P3-3 widget mount | All 9 panels mount in the dock (info, signatures, local, routes, routesBy, userRoutes, structures, kills, comments); live data flows (Info static data, Signatures rows, Comments entry, Routes By real routes) |
| P3-4 collapse | Panel collapse persists across F5 (routesBy exercised) |
| dock ↔ floating round trip | Settings toggle both ways; 9 panels and order intact, floating windows render in floating mode |
| Default theme regression (V5) | RightBar returns, dock UI absent, default floating widgets and lowercase titlebars — no pathfinder bleed |
| Map switch round trip (V4) | Tab → Pathfinder Switch → picker back; dock/theme state intact, no disconnect |
| Stability | ~50 min session incl. all of the above with Routes By active: browser console errors 0, server `[error]` lines 0, no ArgumentError |

## Not verified here (manual checklist)

- Dock drag-reorder within columns (previous agent session verified by hand;
  not re-exercised in this pass — one manual drag + F5 recommended).
- Signatures lazy-delete/undo full flow; Structures CRUD/timers; Local with
  20+ pilots; kills rows (see P4-7 note).

## Screenshots

Reviewed live in the orchestrator session; **not archived**. Programmatic
archiving from the embedded browser pane failed on its security boundary
(cross-origin fetch/POST blocked from page JS; `window.open` is coerced to
same-tab navigation; cross-origin iframe `postMessage` silently dropped).
In-page capture itself works (html-to-image via cdnjs script tag), so if
archival images are wanted, either capture manually (recommended shots: dock
full layout, floating mode, Default-theme regression, dock panels top/bottom)
or run a capture from a normal browser session. Mask character names and
portraits before saving.
