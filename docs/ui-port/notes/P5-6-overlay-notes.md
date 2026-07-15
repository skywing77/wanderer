# P5-6 — Map overlay toggle strip (notes)

Pathfinder-only strip anchored to the map canvas top-right, matching the real
UI (`reference/REAL-UI-OBSERVATIONS.md` §10f: icon strip + collapse caret).

- Component: `assets/js/hooks/Mapper/components/map/MapOverlayStrip/`
- Rendered from `components/map/Map.tsx` inside the `MAP_ROOT_ID` canvas div,
  gated by `theme === AvailableThemes.pathfinder`. Default theme is untouched.
- Collapse state persists via `use-local-storage-state`
  (key `pf:map-overlay-strip:collapsed`) — the same standalone-localStorage
  pattern already used by `RightBar/DebugComponent.tsx`. Only the collapse flag
  is stored; toggle states already persist inside `interfaceSettings`.

## Reference: pathfinder `js/app/map/overlay/overlay.js` `options`

The original strip exposes these overlay options (source cloned read-only for
design reference only, not copied):

| pathfinder option | icon | trigger | wanderer equivalent | decision |
|---|---|---|---|---|
| `filter` (clear scope filter) | fa-filter | active | no user-facing canvas scope filter in wanderer | **excluded** — no equivalent |
| `mapSnapToGrid` | fa-th | active | ReactFlow `snapToGrid` is always on (`Map.tsx`) | **excluded** — confirmed decision (always on) |
| `mapMagnetizer` | fa-magnet | active | no auto-layout / magnetizer feature | **excluded** — confirmed decision (no feature) |
| `systemRegion` (toggle region label) | fa-map-marked-alt | active | nodes always render the region subtitle; no toggle exists | **excluded** — always-on, no toggle to bind |
| `systemCompact` | fa-compress | active | no compact map-node rendering mode | **excluded** — no equivalent |
| `connectionSignatureOverlays` (endpoint sig labels) | fa-link | active | sig↔system linking exists, but endpoint-label overlays are not rendered on edges | **excluded** — rendering not implemented; out of P5-6 scope |
| `systemPopover` (sovereignty) | fa-landmark | hover | sovereignty data is not exposed to the front-end | **excluded** — no data |
| `connection` (WH data created/updated hover) | fa-fighter-jet | hover | connection created/updated timestamps are not exposed to the front-end (`SolarSystemConnection`, `getConnectionInfo` carry neither) | **excluded** — no data |
| `connectionEol` (EOL elapsed hover) | fa-hourglass-end | hover | `marl_eol_time` from `getConnectionInfo` | **included** — hourglass icon; hover→badges wired in P5-7 |

## Items actually included

Only `connectionEol` from the original set has a real wanderer data source, so
to make a genuine "toggle strip" (per the task) the strip also surfaces the
existing wanderer canvas-overlay toggles from `interfaceSettings` — these are
the same map-option toggles pathfinder groups into this strip conceptually, and
they already persist per map:

1. **EOL elapsed** (`pi pi-hourglass`) — hover-reveal action (maps to
   `connectionEol`). In P5-6 the icon lights on hover; P5-7 renders the
   elapsed-time badges on EOL connections.
2. **Highlight Low/High-security systems** (`pi pi-cloud`) — toggles
   `interfaceSettings.isShowKSpace`.
3. **Thicker connections** (`pi pi-share-alt`) — toggles
   `interfaceSettings.isThickConnections`.
4. **Show unsplashed signatures** (`pi pi-eye`) — toggles
   `interfaceSettings.isShowUnsplashedSignatures`.
5. **Collapse caret** (`pi pi-chevron-up` / `-down`) — collapses the strip to
   just the caret; persisted in localStorage.

## Not implemented (documented, no fabricated data)

- **Counter badges** (real UI §10f shows a red `0` + gray `3` stacked under the
  caret). Their data source is ambiguous from the screenshots (candidates:
  pending pings, connections needing attention) and no clear wanderer signal
  maps to them, so they are intentionally omitted rather than fabricated.
