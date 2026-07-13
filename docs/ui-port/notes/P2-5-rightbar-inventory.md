# P2-5 RightBar Relocation Inventory

## Before (as of P2-4, commit `a32b77e8`)

Chrome layout is selected by `interfaceSettings.isShowMenu` (theme-independent):

### `isShowMenu = false` — RightBar mode (`RightBar.tsx`, right icon column)

| # | Item | Icon | Behavior | Gate |
|---|---|---|---|---|
| 1 | Tracking status | `pi pi-user-plus` | `onShowTrackingDialog` (from `MapRootContent`) | `TRACK_CHARACTER` |
| 2 | Search (`TopSearch` via `customBtn`) | `pi pi-search` | Opens system-search sidebar | `TRACK_CHARACTER` (RightBar placement only) |
| 3 | On the map | `pi pi-hashtag` | `onShowOnTheMap` | `TRACK_CHARACTER` |
| 4 | Wormholes Reference | `pi pi-bullseye` | `onShowWormholesReference` | `TRACK_CHARACTER` |
| 5 | `additionalContent` | — | `<PingsInterface hasLeftOffset />` (ping bell + toast) | ping exists |
| 6 | Map user settings | `pi pi-cog` | `onShowMapSettings` | none |
| 7 | Imperial Space highlight toggle | `hero-cloud(-solid)` | toggles `interfaceSettings.isShowKSpace` | none |
| 8 | Switch to menu | `pi pi-window-minimize` | toggles `interfaceSettings.isShowMenu` | none |

### `isShowMenu = true` — menu mode (Topbar children)

`TopSearch` (ungated) + `PingsInterface` + `MapContextMenu` popup containing:
Tracking / Character Activity (`OutCommand.showActivity`) / On the map /
Wormholes Ref. (all gated by `TRACK_CHARACTER`) + Settings + "Dock menu"
(toggles `isShowMenu`). Note: **K-Space toggle is not reachable in this mode**
(pre-existing gap in menu mode); **Character Activity is not reachable in
RightBar mode** (pre-existing gap in the other direction).

## After — pathfinder theme mapping (this task)

Pathfinder theme now uses one unconditional chrome branch in
`MapRootContent.tsx`: no RightBar, full-width two-row Topbar. All actions live
in the header. Default theme: both branches above render byte-identically to
before (the pathfinder branch was added in front; `RightBar.tsx` untouched).

| RightBar/menu item | New location in pathfinder theme | Gate preserved? |
|---|---|---|
| Tracking status | Header hamburger → "Tracking" | Yes (`TRACK_CHARACTER`) |
| Search (`TopSearch`) | Direct header icon (left of ping bell), via existing `customBtn` render prop | Ungated, matching previous menu-mode behavior (superset of RightBar's gated placement) |
| On the map | Header hamburger → "On the map" | Yes |
| Wormholes Reference | Header hamburger → "Wormholes Ref." | Yes |
| Pings (`additionalContent`) | Direct header element (`<PingsInterface />`, no left offset — no right column anymore) | ping exists (unchanged) |
| Map user settings | Header hamburger → "Settings" | none (unchanged) |
| Imperial Space toggle | Header hamburger → "Highlight/Hide Imperial Space" (label + `hero-cloud(-solid)` icon reflect current state) | none (unchanged); now also reachable in pathfinder, closing the old menu-mode gap |
| Switch to menu / Dock menu (`isShowMenu`) | Header hamburger → "Dock menu" | none. In pathfinder the chrome no longer depends on `isShowMenu`, but the setting still controls the Default-theme layout and the minimap offset (`MapWrapper.tsx`), so it stays exposed. Candidate for removal in a later task if judged confusing. |
| Character Activity (menu-mode only before) | Header hamburger → "Character Activity" (`OutCommand.showActivity`) | Yes — now reachable in pathfinder regardless of `isShowMenu`, closing the old RightBar-mode gap |

**Result: 0 items dropped.** The hamburger placeholder from P2-4 is now the
live `TopbarMenu` (PrimeReact popup `Menu`, ESC/outside-click close handled by
PrimeReact). Dialog open-handlers remain owned by `MapRootContent` and are
passed as props — no logic duplicated. The only duplicated artifact is the
menu *item list* itself (`TopbarMenu.tsx` mirrors `MapContextMenu.tsx` plus
the two RightBar toggles): extending `MapContextMenu` was not possible within
the P2-5 file boundary (`components/mapRootContent/components/MapContextMenu/`
is out of bounds).

## Files touched

- `assets/js/hooks/Mapper/components/topbar/TopbarMenu.tsx` (new) — hamburger + popup menu.
- `assets/js/hooks/Mapper/components/topbar/Topbar.tsx` — `menu?: ReactNode` prop replaces the disabled placeholder; Default layout ignores it.
- `assets/js/hooks/Mapper/components/topbar/Topbar.module.scss` — `MenuToggle` enabled styling (hover/focus states); `HeaderRow` height 32px → 40px to contain the 35px portraits / 33px ping button.
- `assets/js/hooks/Mapper/components/mapRootContent/MapRootContent.tsx` — new leading pathfinder branch (Topbar + TopbarMenu + search/pings children, no RightBar); default branches untouched.
- `assets/js/hooks/Mapper/components/topbar/Topbar.test.tsx` — placeholder test replaced with menu-slot tests (pathfinder renders it last in header actions; Default ignores it).
- `assets/js/hooks/Mapper/components/topbar/TopbarMenu.test.tsx` (new) — 5 tests: full item list, permission gating, handler routing, `showActivity` bridge command, both interface-setting toggles.

`RightBar.tsx` was **not modified** — its render is skipped by the theme
branch in `MapRootContent` only.

## Known gaps / follow-ups

- "Dock menu" item is a near-no-op inside pathfinder (see table); kept for
  inventory completeness.
- The popup `Menu` uses stock PrimeReact styling (pathfinder-app-theme.scss
  does not skin `.p-menu`, and that shared file is out of bounds for this
  task). Menu skinning can ride along with a later dialog-polish task (P5-5).
