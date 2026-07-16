# P4-8 Routes Security Strip

Scope: `assets/js/hooks/Mapper/components/mapInterface/widgets/RoutesWidget/`
only (`RoutesWidget.tsx`/`.module.scss`, `RoutesList/RoutesList.tsx`/`.module.scss`,
new `helpers/`). No backend, LiveView event, `mapHandlers.ts`, or shared-contract
change. Reference: `EXECUTION-PLAN-AND-HANDOFF.md` P4-8 acceptance criteria,
`REAL-UI-OBSERVATIONS.md` §10a.

## 1. Inventory — what already existed (not re-implemented)

Read from `RoutesWidget.tsx`, `RoutesList/RoutesList.tsx`, `RoutesProvider.tsx`,
`types.ts`, and the three wrappers (`WRoutesPublic`, `WRoutesUser`, `WRoutesBy`)
before writing any code:

- **Jump count column** — already rendered: `route.has_connection ?
  (route.systems?.length ?? 2) : ''` (`RoutesWidget.tsx`). Left untouched.
- **Route strip** — already rendered per-hop as a colored dot (`RouteSystem` in
  `RoutesList.tsx`), colored via the existing `getBackgroundClass` /
  `getShapeClass` helpers (`components/map/helpers/`), which already read each
  hop's real `security` / `system_class` / `triglavian_invasion_status` from
  `SolarSystemStaticInfoRaw`. Only the *shape* (circle, forced by
  `RoutesList.module.scss`'s pathfinder override) needed to change — the color
  mapping itself was already correct and is reused unchanged.
- **No-connection state** — already renders "No connection" (`RoutesList.tsx`
  early return). Needed a Pathfinder-only red "Not Found" variant, not a new
  state.
- **Hub/route actions** — add hub (`+`), toggle hub, open system menu (bars
  icon → `ContextMenuSystemInfo`), center-on-click, right-click reload —
  all in `RoutesWidget.tsx`/`RoutesList.tsx`, untouched.
- **Selectors** — `WRoutesBy`'s scope (`All`/`High`) and category
  (`Blue Loot`/`Thera`/…) dropdowns, `WRoutesPublic`/`WRoutesUser`'s "Show
  shortest" checkbox and Add-System dialog — all render through
  `RoutesWidgetComp`/`renderContent`, untouched.
- **Tooltip** — `WdTooltip` + `SystemViewStandalone` per-hop hover popup,
  untouched.
- **Empty states** — "System is not selected", "Routes not set" /
  `nohubsPlaceholder`, restricted-subscription message — untouched.
- **Wrappers** (`WRoutesPublic.tsx`, `WRoutesUser.tsx`, `WRoutesBy.tsx`) — pure
  pass-through to `RoutesWidget`; none needed a code change for this task.

## 2. Gaps implemented

1. **Continuous square-segment strip** (Pathfinder theme only). Previously
   `RoutesList.module.scss` forced every pathfinder-theme segment to a circle
   (`border-radius: 50%`), which is the "dot list" the acceptance criteria
   calls out as wrong. Fixed:
   - `RoutesList.tsx`: `RouteSystem` now only applies `getShapeClass` (circle
     for wormhole, triangle for pochven/triglavian) in the **Default** theme.
     In Pathfinder theme the shape class is skipped entirely, so every hop is
     a plain square — matching §10a's "정사각 세그먼트" description, which
     shows uniform squares regardless of system type.
   - `RoutesList.module.scss`: pathfinder segments are `border-radius: 0`,
     zero `gap` on the row (`.RoutesListRoot`), and a 1px inset divider
     (`box-shadow: inset -1px 0 0 …`) between adjacent tiles (removed on
     `:last-child`) so the strip reads as touching angular tiles, not a single
     blurred bar and not spaced dots. Hover feedback changed from `scale()`
     (which would make a circle pop out symmetrically) to `scaleY()` +
     `z-index` so a hovered tile doesn't visually overlap its neighbors in a
     touching strip.
   - Default theme's `.RouteSystem`/`.RoutesListRoot` base rules (outside the
     `:global(.pathfinder-theme) &` nesting) are untouched.

2. **Average security column** (Pathfinder theme only, see §3 for why this is
   safe to compute). `RoutesWidget.tsx` renders a 3rd numeric column between
   jump count and the strip, only when `interfaceSettings.theme ===
   AvailableThemes.pathfinder`; `RoutesWidget.module.scss`'s pathfinder grid
   goes from 3 to 4 columns (`nth-child(3n±…)` → `nth-child(4n±…)`). Default
   theme keeps its literal 3-column grid — the 4th cell is never rendered
   there, so nothing shifts.

3. **Red "Not Found" state** (Pathfinder theme only). `RoutesList.tsx`'s
   no-connection branch now checks theme: Pathfinder renders `Not Found` in
   `--pf-red` (`#d9534f`, an existing token from `pathfinder-theme.scss`);
   Default keeps the original `No connection` text/styling byte-for-byte.

## 3. Average security — computability check (per task instructions)

Before implementing, checked whether "average security" can be computed
**exactly** from data already in the Routes payload, per the instruction not
to fabricate values.

- `Route.mapped_systems` (built in `RoutesWidget.tsx` from
  `routesList.systems_static_data`, itself sourced from the existing
  `getRoutes`/`getUserRoutes`/`getRoutesBy` OutCommand responses) is typed as
  `SolarSystemStaticInfoRaw[]`, which carries a real `security: string` field
  per hop (`assets/js/hooks/Mapper/types/system.ts`) — the same field
  `getBackgroundClass` already uses to color each segment. This field is
  populated for both k-space and w-space systems (backend: `security` is a
  plain Ash `:string` attribute on `MapSolarSystem`,
  `lib/wanderer_app/api/map_solar_system.ex:126`, read into
  `system_static_info_cache` unconditionally,
  `lib/wanderer_app/cached_info.ex:96-149` — not gated on space type).
  Values seen in `SECURITY_BACKGROUND_CLASSES`
  (`components/map/constants.ts`) run the full `-1.0`…`1.0` range in 0.1
  increments, confirming both high/low/null-sec and wormhole systems carry a
  real value, not a placeholder.
- **Verdict: computable exactly**, no fabrication needed. Implemented
  `getAverageRouteSecurity` (`helpers/routeSecurity.ts`) as a pure arithmetic
  mean of `parseFloat(security)` over the hops that make up the strip
  (`route.mapped_systems`), formatted to 2 decimals
  (`formatAverageSecurity`) — matching the reference example exactly
  (§10a: a 32-jump route averaging to `0.45`; two systems at security `0.5`
  and `0.4` average to exactly `0.45`, the same number of decimal places
  observed).
- Hops whose static data hasn't resolved yet (`undefined` placeholders,
  already filtered out of the visible strip by the existing `.filter(Boolean)`
  in `RoutesList.tsx`) or whose `security` fails to parse are **skipped**, not
  treated as `0` — this is a deliberate choice so a still-loading hop can't
  silently pull the average toward 0 (or drag it away from the correct value
  once the data finishes loading). If every hop is unresolved the column
  renders empty, the same way the pre-existing jump-count column already
  renders empty for a no-connection row.
- The average is computed purely in the render path (no new backend call, no
  new event, no change to `mapHandlers.ts` or `Route`/`RoutesList` types).

## 4. Not implemented / excluded, with reasoning

- **No live-data / empty-result runtime verification.** The acceptance
  criteria call for confirming jump count / average security / route column /
  `Not Found` "실데이터와 빈 결과에서" (with real data and empty results).
  This worker environment has no Elixir/Mix/devcontainer (per task
  instructions, the backend gate was explicitly waived for this task), so no
  `make start` / browser session was available. All checks in this note are
  static: `tsc`, `eslint`, `jest`, and `vite build`. Live-browser confirmation
  (real hub route with a long jump count, a genuinely disconnected
  destination, dock/floating, F5, Default-theme screenshot diff) is left for
  the Wave 3 integrated runtime audit (`WAVE3-VERIFICATION.md`), consistent
  with how P5-2…P5-7 were also left "code merged, runtime unverified" in
  `EXECUTION-PLAN-AND-HANDOFF.md`.
- **No shape distinction (circle for wormhole hops) preserved inside the
  Pathfinder strip.** The reference screenshot (§10a) shows uniform squares
  with no visual carve-out for wormhole hops, so shape differentiation was
  deliberately dropped for Pathfinder only; Default theme's existing
  circle/triangle/square-by-type rendering is unchanged.
- **No new color tokens.** All segment colors reuse the existing
  `eve-security-background-*` / `eve-wh-type-background-*` /
  `eve-kind-background-*` classes (`components/map/styles/eve-common.scss`);
  the only new token reference is the existing `--pf-red` for the "Not Found"
  text.

## 5. Gate results (this worktree, before → after)

- `npx tsc --noEmit` (via `node node_modules/typescript/bin/tsc --noEmit`,
  npx resolved a bogus global `tsc` package through the worktree's
  `node_modules` junction): 93 errors before, 93 after — diff of the two full
  outputs is empty (no new/changed lines).
- `npx eslint js/hooks/Mapper --ext .ts,.tsx` (via
  `node node_modules/eslint/bin/eslint.js …`): 269 problems (207 errors, 62
  warnings) before and after — diff of the two full outputs is empty.
- `npx jest` (via `node node_modules/jest/bin/jest.js --silent`): 9 suites / 44
  tests before → 10 suites / 55 tests after, all passing (added
  `helpers/routeSecurity.test.ts`, 11 new cases).
- `npm run build` (`vite build --emptyOutDir false`): succeeds, exit 0.

## 6. Files changed

- `assets/js/hooks/Mapper/components/mapInterface/widgets/RoutesWidget/RoutesWidget.tsx`
- `assets/js/hooks/Mapper/components/mapInterface/widgets/RoutesWidget/RoutesWidget.module.scss`
- `assets/js/hooks/Mapper/components/mapInterface/widgets/RoutesWidget/RoutesList/RoutesList.tsx`
- `assets/js/hooks/Mapper/components/mapInterface/widgets/RoutesWidget/RoutesList/RoutesList.module.scss`
- `assets/js/hooks/Mapper/components/mapInterface/widgets/RoutesWidget/helpers/routeSecurity.ts` (new)
- `assets/js/hooks/Mapper/components/mapInterface/widgets/RoutesWidget/helpers/routeSecurity.test.ts` (new)
- `assets/js/hooks/Mapper/components/mapInterface/widgets/RoutesWidget/helpers/index.ts` (new)
- `docs/ui-port/notes/P4-8-routes-strip.md` (new, this file)

No changes were needed in `WRoutesPublic.tsx`, `WRoutesUser.tsx`, or
`WRoutesBy.tsx` — confirmed by inventory (§1) that all three are pure
pass-throughs to `RoutesWidget`, and no `PingRoute.tsx` (the other consumer of
the shared `RoutesList` component) behavior depends on props this task
changed.
