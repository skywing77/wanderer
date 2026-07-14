# P2-4 Topbar Functional Inventory

## Before (baseline, commit `44ed4128` + P2-1..P2-3)

`Topbar.tsx` renders one flex row (`<header>` for pathfinder theme, `<nav>` for
default theme — same markup/classes otherwise) containing, in DOM order:

| # | Element | Source | Behavior |
|---|---|---|---|
| 1 | Map tabs (`pathfinder` theme only) | `MapTabs` (`maps={availableMaps}`, `activeSlug={map_slug}`) | Renders one button per available map (name + scope hint badges). Click on an inactive tab calls `outCommand({ type: OutCommand.changeMap, data: { map_slug } })`. Active tab is not clickable (no-op). Horizontal scroll when tabs overflow (`overflow-x: auto`). |
| 2 | Spacer (`default` theme only) | `<span className="flex-1">` | Pure layout filler, no behavior. |
| 3 | Spacer | `<span className="mr-2">` | Pure layout filler, no behavior. |
| 4 | Character strip | `Characters` (`data={charsToShow}` = own characters filtered by `userCharacters`, sorted online-first) | For each character: portrait (online/offline/expired opacity), main-character star badge, following double-chevron badge, docked indicator, expired-token warning icon, tooltip with name (or "Token is expired for X"). Click calls `outCommand({ type: OutCommand.startTracking, data: { character_eve_id } })` then emits `Commands.centerSystem` for the character's current system. |
| 5 | `{children}` — conditional on `interfaceSettings.isShowMenu` (a pre-existing, theme-independent setting; default `false`) | Passed in from `MapRootContent.tsx` | When `isShowMenu` is `true`: `<div className="flex items-center ml-1">` containing `TopSearch` (search icon button opening a system-search sidebar), `PingsInterface` (pings icon/list), `MapContextMenu` (hamburger "sliders" icon opening a popup menu with Tracking / Character Activity / On the map / Wormholes Ref. / Settings / "Dock menu" toggle — visibility of the tracking-related items gated by `UserPermission.TRACK_CHARACTER`). When `isShowMenu` is `false`: no children passed; those same actions live in the separate `RightBar` vertical icon column instead (out of `Topbar`'s scope, owned by `MapRootContent.tsx` / `RightBar.tsx`). |

Container element itself: `px-2 flex items-center justify-center min-w-0 h-12
pointer-events-auto border-b border-stone-800 bg-gray-800 bg-opacity-5
bg-opacity-70 bg-neutral-900` — single 48px-tall row, identical for both
themes except the tag name and the presence of `MapTabs`/spacer at slot 1/2.

No other buttons, toggles, or interactive elements exist inside `Topbar.tsx`
itself. (RightBar's 5 icon buttons — Tracking, Show on the map, Wormholes Ref,
Map Settings, K-Space highlight toggle, "Switch to menu" — are a sibling
component, out of scope for this task per the P2-5 boundary.)

## Goal (this task)

Restructure the **pathfinder-theme** layout only into two stacked rows:

- **Header row**: left = logo mark + current map name; right = everything
  that used to sit in slot 4/5 above (`Characters` + conditional `{children}`),
  plus a new disabled placeholder for the P2-5 menu toggle.
- **Map-tabs row**: `MapTabs`, moved to its own row below the header row.

**Default theme is byte-identical to baseline** — same single `<nav>` row,
same class list, same child order, same conditional `{children}`.

## After — 1:1 reconciliation

| # | Element | Before slot | After slot (pathfinder) | Preserved? |
|---|---|---|---|---|
| 1 | `MapTabs` (tab buttons, click → `changeMap`, scroll-on-overflow) | Row 1, slot 1 | Row 2 (own row, full width) | Yes — same component, same props, unmodified `MapTabs.tsx`/`MapTabs.module.scss`. |
| 2 | Default-theme spacer (`flex-1`) | Row 1, slot 1 (default only) | Unchanged — default branch untouched | Yes (default theme unaffected). |
| 3 | `mr-2` spacer | Row 1, slot 2 | Removed for pathfinder (new flex layout uses `gap` instead); **kept as-is for default theme**. | N/A for pathfinder (layout mechanism changed, not a feature); Yes for default. |
| 4 | `Characters` (portraits, tooltips, main/following/expired/docked badges, click → `startTracking` + `centerSystem`) | Row 1, slot 4 | Header row, right side | Yes — same `Characters` component, same `data={charsToShow}`, unmodified. |
| 5 | `{children}` (`TopSearch` / `PingsInterface` / `MapContextMenu`, when `isShowMenu`) | Row 1, slot 5 | Header row, right side, after `Characters` (same relative order as before) | Yes — same children prop, same render position relative to `Characters`. |
| 6 | (new) Logo mark + current map name | — | Header row, left side | New. Map name resolved via `availableMaps.find(m => m.slug === map_slug)?.name`, falls back to the raw slug if not found (e.g. before `init` resolves). |
| 7 | (new) Menu-toggle placeholder (hamburger icon) | — | Header row, right edge | New, intentionally inert (`disabled`, no `onClick`) — reserved for P2-5 (RightBar → header menu migration). Not wired to any behavior in this task. |

**Result: 0 features dropped.** Every interactive element and piece of data
present before this task (map tabs, character tracking/centering, search,
pings, hamburger context menu with its permission gating) is still reachable
in the pathfinder-theme layout after restructuring, in the same relative
order. The only net-new elements are non-interactive (logo/map-name label)
or explicitly inert placeholders (menu-toggle button, to be wired in P2-5).

## Addendum (P2-6)

The Brand block (item #6: "W" mark + current map name) was removed in P2-6.
Runtime verification found it rendered underneath the LiveView-owned top
controls (sidebar toggle + map picker + icons), which live outside the theme
root and overlay the same screen area; the map picker won visually and the
brand was hidden. The map name is already shown by the LiveView picker and by
the active map tab, so the block was redundant. The left of the header row is
now an empty spacer (`HeaderSpacer`) that keeps that area clear.

Follow-up idea (separate task, do not fold into Phase 2): long-term, the
pathfinder theme should hide the LiveView top controls entirely and let the
React header own the logo/map name, which is more faithful to the original
layout in plan §3.1 — that requires LiveView template changes, hence a
dedicated task.

## Explicitly out of scope / deferred

- **Server status (TQ online, sync status)**: no such data exists anywhere in
  `useMapRootState()` / `mapHandlers.ts` on the client today (confirmed by
  search — no `tranquility`/`server_status`/`serverStatus` fields). Per the
  task brief, this is skipped rather than adding a new backend event. Left as
  a gap for a future task if the orchestrator wants a new `Commands`/ESI
  status entry (would need backend work, out of this task's file boundary).
- **Menu-toggle (hamburger) real behavior**: reserved visually only; P2-5
  owns wiring it to the RightBar-item migration.
- **RightBar itself**: untouched, per file-boundary constraint.
