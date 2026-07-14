# P5-1 Context Menu Inventory (wanderer vs. pathfinder)

Investigation only — no code changes. Baseline commit: `efc4f8c4` (`feat(ui-port): P2-5 relocate rightbar actions`, branch `pathfinder-ui-integration`). Pathfinder reference: `goryn-clade/pathfinder` `main`, shallow-cloned to a scratch dir for this task (not committed).

Goal: give P5-2 (system menu rework) and P5-3 (connection/root menu rework) a single document that lists every current wanderer context-menu item with its data source, plus every pathfinder item, plus a 3-way diff with a feasibility call for anything pathfinder has that wanderer doesn't.

## 1. Wanderer — full inventory

Wanderer has **6** distinct context-menu/menu components under `assets/js/hooks/Mapper/components/contexts/` and `assets/js/hooks/Mapper/components/map/components/`. All except `MapContextMenu` are PrimeReact `ContextMenu` (right-click, `.show(e)`) instances coordinated by a singleton `ctxManager` (`assets/js/hooks/Mapper/utils/contextManager.ts`) that force-closes any other open context menu before opening a new one (`ctxManager.next(id, ref)`), so only one can be visible at a time. `MapContextMenu` is a **left-click popup `Menu`** (toolbar/hamburger), not a right-click context menu — see note in 1.2.

### 1.1 `ContextMenuRoot` — empty map canvas, right-click

- Files: `assets/js/hooks/Mapper/components/map/components/ContextMenuRoot/ContextMenuRoot.tsx`, `useContextMenuRootHandlers.ts`
- Trigger: `onPaneContextMenu` in `Map.tsx` (reactflow pane, i.e. empty canvas) → `ctxManager.next('ctxRoot', ...)`
- Wired in: `Map.tsx` (`useContextMenuRootHandlers({ onAddSystem, onCommand })`)

| Label | Icon | Action | Condition / gate |
|---|---|---|---|
| Add System | `pi pi-plus` | `onAddSystem` → opens `AddSystemDialog` at click coords (owned by `MapWrapper.tsx`) | always |
| Paste | `pi pi-clipboard` | `onPasteSystemsAnsConnections` → `OutCommand.manualPasteSystemsAndConnections` with systems/connections decoded from clipboard (`decodeUriBase64ToJson`) recentered at cursor | item only rendered if `navigator.clipboard.readText()` decodes to a valid `{systems, connections}` payload on menu open; **disabled** (with `MenuItemWithInfo` tooltip "blocked because you don't have permission to Paste") unless `checkPermissions(userPermissions, options.allowed_paste_for)` |

Clipboard payload is produced by `ContextMenuSystemMultiple`'s "Copy" action (see 1.5), so paste is a wanderer-internal system/connection clone flow, not an OS-clipboard/text feature.

### 1.2 `MapContextMenu` — **not** a right-click menu

- File: `assets/js/hooks/Mapper/components/mapRootContent/components/MapContextMenu/MapContextMenu.tsx`
- Trigger: left-click on a toolbar button (`pi pi-sliders-h`) — PrimeReact `Menu` popup. Wired into `MapRootContent.tsx` (pathfinder-theme hamburger) and duplicated as loose icons in `RightBar.tsx` (Default theme). Already fully inventoried/relocated in P2-4/P2-5 (`docs/ui-port/notes/P2-4-topbar-inventory.md`, `P2-5-rightbar-inventory.md`) — included here only so P5-2/P5-3 don't confuse it with pathfinder's right-click "map" context menu (§2.1). **Not in scope for P5-2/P5-3 rework.**

| Label | Icon | Action | Gate |
|---|---|---|---|
| Tracking | `pi pi-user-plus` | `onShowTrackingDialog` | `TRACK_CHARACTER` |
| Character Activity | `pi pi-chart-bar` | `OutCommand.showActivity` | `TRACK_CHARACTER` |
| On the map | `pi pi-hashtag` | `onShowOnTheMap` | `TRACK_CHARACTER` |
| Wormholes Ref. | `pi pi-bullseye` | `onShowWormholesReference` | `TRACK_CHARACTER` |
| Settings | `pi pi-cog` | `onShowMapSettings` | none |
| Dock menu | `pi pi-window-maximize` | toggles `interfaceSettings.isShowMenu` | none |

### 1.3 `ContextMenuSystem` — single system node, right-click

- Files: `assets/js/hooks/Mapper/components/contexts/ContextMenuSystem/{ContextMenuSystem.tsx,useContextMenuSystemItems.tsx,useContextMenuSystemHandlers.ts,hooks/*}`
- Trigger: `onNodeContextMenu`-style `open(ev, systemId)` — wired in `MapWrapper.tsx` (`useContextMenuSystemHandlers({ systems, hubs, userHubs, outCommand })`)
- `ctxManager` id: `'ctxSys'`

Item order as built by `useContextMenuSystemItems.tsx`:

| # | Label | Icon | Action / OutCommand | Condition / gate |
|---|---|---|---|---|
| 1 | `FastSystemActions` row (template, not a real item) | zkillboard / Anoikis / Dotlan link icons, copy-name, edit-pencil | `window.open` to zkb/anoik.is/dotlan; `navigator.clipboard.writeText(systemName)`; `onOpenSettings` → `OutCommand.openSettings` | edit-pencil only shown (`showEdit`) in this menu, not in `ContextMenuSystemInfo`'s copy of the row |
| 2 | separator | — | — | — |
| 3 | **Tag** (submenu) | `pi pi-hashtag`, gradient-highlighted if a tag is set | Grid of buttons `A–I, X, Y, Z, 0–9` + a "clear" (`pi-ban`) button → `onSystemTag(val?)` → `OutCommand.updateSystemTag` | always |
| 4 | **Status** (submenu) | `pi pi-bolt`, gradient-highlighted if status ≠ unknown | 7 options from `STATUSES_ORDER`: Clear(unknown)/Home/Friendly/Looking for/Warning/Target/Dangerous, each colored via `STATUS_COLOR_CLASSES` → `onSystemStatus(val)` → `OutCommand.updateSystemStatus` | "Clear" option hidden once a status is already set (`STATUSES_ORDER.slice(1)`) — i.e. re-selecting the same status isn't offered, only switching away is |
| 5 | **Labels** (submenu) | `pi pi-bookmark`, gradient-highlighted if any label set | "Clear custom label" (only if a custom label exists) → "Custom label" (`pi-language`, opens `onCustomLabelDialog` → `SystemLinkSignatureDialog`-style custom text dialog) → separator → 6 preset labels (Label A/B/C/1/2/3) toggled via `LabelsManager` → `onSystemLabels(val)` → `OutCommand.updateSystemLabels` | preset list drops "Clear" once any label is set |
| 6 | **Waypoint** (submenu, conditional) | `pi pi-compass` | Per-online-character (or single "All"/single-char shortcut) × {Set Destination (`pi-send`), Add Waypoint (`pi-directions-alt`), Add Waypoint Front (`pi-directions`)} → `onWaypointSet` → `OutCommand.setAutopilotWaypoint` | only rendered if system class is known-space or Pochven (`isKnownSpace`/`isPochvenSpace`) **and** ≥1 online character exists (`useGetOwnOnlineCharacters`) |
| 7 | Add Route / Remove Route | `MapAddIcon` / `MapDeleteIcon` | toggles system in/out of `hubs` → `OutCommand.addHub` / `OutCommand.deleteHub` | always |
| 8 | Add User Route / Remove User Route | `MapUserAddIcon` / `MapUserDeleteIcon` | toggles system in/out of `userHubs` → `OutCommand.addUserHub` / `OutCommand.deleteUserHub` | only if `isSubscriptionActive` **and** the User Routes widget is currently open (`windowsSettings.visible` contains `WidgetsIds.userRoutes`) |
| 9 | separator | — | — | — |
| 10 | Ping: RALLY / Cancel: RALLY | `hero-signal` (cyan) / `hero-signal-slash` (red) | not set → opens `SystemPingDialog` (`setOpenPing`); already set → `OutCommand.cancelPing` | `disabled` + info tooltip ("Locked. Ping can be set only for one system.") unless `isSubscriptionActive` **and** (no ping exists yet OR the existing ping is on this system) |
| 11 | Unlock | `pi pi-lock-open` | `onLockToggle` → `OutCommand.updateSystemLocked` | shown only if `system.locked && canLockSystem` (`UserPermission.LOCK_SYSTEM`) |
| 11′ | Lock | `pi pi-lock` | `onLockToggle` → `OutCommand.updateSystemLocked` | shown only if `!system.locked && canManageSystem` (`UserPermission.UPDATE_SYSTEM`) |
| 12 | separator + Delete | red `pi pi-trash` | `onDeleteSystem` → `OutCommand.deleteSystems` (single-element array) | whole block shown only if `canDeleteSystem` (`UserPermission.DELETE_SYSTEM`) **and** `!system.locked`; item itself `disabled` (info tooltip "Locked. System can not be deleted until ping set.") while a ping is active on this system |

Note: `onSystemTemporaryName` and a commented-out `onTogglePingRally` exist in `useContextMenuSystemHandlers.ts` but are **not wired into any menu item** currently (dead/reserved code — `OutCommand.updateSystemTemporaryName` handler exists but nothing calls `onSystemTemporaryName`).

### 1.4 `ContextMenuSystemInfo` — system chip inside the Routes widget, right-click

- Files: `assets/js/hooks/Mapper/components/contexts/ContextMenuSystemInfo/*`
- Trigger: wired in `RoutesWidget.tsx` (`useContextMenuSystemInfoHandlers()`), for systems shown in route search results (which may or may not be on the map yet)
- `ctxManager` id: `'ctxSysInfo'`

| # | Label | Icon | Action | Condition |
|---|---|---|---|---|
| 1 | `FastSystemActions` row (no edit button) | zkb/Anoikis/Dotlan/copy | same as §1.3 #1 minus `onOpenSettings` edit icon | always |
| 2 | separator | — | — | — |
| 3 | **In Jump Planner** (submenu, `useJumpPlannerMenu`) | `pi pi-send` | Black Ops / Jump Freighter / Rorqual (if origin∈{HS,LS,NS}∧dest∈{LS,NS}) and/or Capital / Super Capital (if both origin & dest ∈{LS,NS}) → `window.open('https://evemaps.dotlan.net/jump/<ship>,544/<from>:<to>')` | requires a `systemIdFrom` (route origin) and computed via `isPossibleSpace` on system classes; **not used by `ContextMenuSystem`** (§1.3) at all — jump planner is Routes-widget-only |
| 4 | **Waypoint** (submenu) | same as §1.3 #6 | same | same condition |
| 5 | **Stations** (submenu, conditional) | `pi pi-map-marker` | per-station (sorted by distance, `sortStationsByDistance`) → per-character × {Set Destination/Add Waypoint/Add Waypoint Front} targeting the station id instead of the system id | only if the matched `route.stations` is non-empty |
| 6 | Add Route / Remove Route | Map(Add\|Delete)Icon | `toggleHubCommand` (from `RoutesProvider`) | only if `toggleHubCommand` is provided by the routes context |
| 7 | Add to map | `pi pi-plus` | `onAddSystem` → `OutCommand.manualAddSystem` then `emitMapEvent(Commands.centerSystem)` after 200 ms | only if the system is **not** already on the map (`!systemOnMap`) |

This menu is a superset of §1.3 for systems reached via route search (adds Jump Planner + Stations, drops Tag/Status/Labels/User-Route/Ping/Lock/Delete since those only make sense for systems already on the map).

### 1.5 `ContextMenuSystemMultiple` — multi-selected system nodes, right-click

- Files: `assets/js/hooks/Mapper/components/contexts/ContextMenuSystemMultiple/*`
- Trigger: `onSelectionContextMenu` in `Map.tsx` → `handleSystemMultipleContext`, wired in `MapWrapper.tsx`
- `ctxManager` id: `'ctxSysMult'`

| Label | Icon | Action | Condition / gate |
|---|---|---|---|
| Delete | red `pi pi-trash` | `onDeleteSystems` → `OutCommand.deleteSystems` with ids filtered to exclude locked systems and the system currently holding the active ping | always shown (no permission check on this item itself — filtering happens in the handler, not menu visibility) |
| separator | — | — | — |
| Copy | `pi pi-copy` | `onCopySystems` → `navigator.clipboard.writeText(encodeJsonToUriBase64({systems, connections}))` (connections = only those with both endpoints in the selection) + success toast | `disabled` (info tooltip) unless `checkPermissions(userPermissions, options.allowed_copy_for)` |

### 1.6 `ContextMenuConnection` — edge, right-click

- Files: `assets/js/hooks/Mapper/components/map/components/ContextMenuConnection/{ContextMenuConnection.tsx,useContextMenuConnectionHandlers.ts,LifetimeActionsWrapper.tsx,MassStatusActionsWrapper.tsx,ShipSizeActionsWrapper.tsx}`
- Trigger: `onEdgeContextMenu` in `Map.tsx` → `handleConnectionContext`, wired in `Map.tsx` directly (not `MapWrapper.tsx`)
- `ctxManager` id: `'ctxConn'`
- No client-side permission gating at all in this menu (`checkPermissions`/`UserPermission.DELETE_CONNECTION`/`ADD_CONNECTION` are never referenced here) — presumably server-enforced only.

Content branches on `edge.data.type` (`ConnectionType.wormhole | gate | bridge` — **no "abyssal" type exists in wanderer**, see §3):

**`type === bridge`:**
| Label | Icon | Action |
|---|---|---|
| Set as Wormhole | `pi hero-arrow-uturn-left` | `onChangeType(ConnectionType.wormhole)` → `OutCommand.updateConnectionType` |
| Disconnect | `pi pi-trash` | `onDeleteConnection` → `OutCommand.manualDeleteConnection` |

**`type === gate`:**
| Label | Icon | Action |
|---|---|---|
| Disconnect | `pi pi-trash` | `onDeleteConnection` → `OutCommand.manualDeleteConnection` |

**`type === wormhole` (default/undefined too):**
| # | Item | Detail | Action |
|---|---|---|---|
| 1 | **Life time** row (template) | `WdLifetimeSelector`: 1H / 4H / 4.5H / 16H / 24H(default) / 48H buttons | `onChangeTimeState(lifetime)` → `OutCommand.updateConnectionTimeStatus` |
| 2 | **Mass status** row (template, hidden if `ship_size_type === small`) | `WdMassStatusSelector`: Normal(default) / Half / Verge | `onChangeMassState(status)` → `OutCommand.updateConnectionMassStatus` |
| 3 | **Ship size** row (template) | `WdShipSizeSelector`: small/medium/large(default)/freight/capital | `onChangeShipSizeStatus(status)` → `OutCommand.updateConnectionShipSizeType`; if set to `small`, **also** force-resets mass status to `normal` via a second `OutCommand.updateConnectionMassStatus` call |
| 4 | Save mass | `pi pi-lock`, highlighted (`ConnectionSave` class) if locked | `onToggleMassSave(!locked)` → `OutCommand.updateConnectionLocked` |
| 5 | Set as Bridge (conditional) | `pi hero-forward` | `onChangeType(ConnectionType.bridge)` → `OutCommand.updateConnectionType`; only shown if **both** endpoints resolve to nullsec (`isNullsecSpace`) via `getSystemStaticInfo` |
| 6 | Disconnect | red `pi pi-trash` | `onDeleteConnection` → `OutCommand.manualDeleteConnection` |

---

## 2. Pathfinder — full inventory

Source: `js/app/map/contextmenu.js` (menu **templates**, static definitions) + `js/app/map/map.js` (menu **wiring**: `getContextMenuConfig`/`get{System,Map,Connection,Endpoint}ContextMenuConfig` build `{hidden[], active[], disabled[]}` per open, and `systemActions`/`mapActions`/`connectionActions`/`endpointActions` are the `selectCallback`s). Architecture: jQuery + jsPlumb Toolkit, single shared Mustache-rendered `<ul>` per menu type, action dispatch by `data-action` string via one delegated click handler (`selectHandler`). Exactly **4** menus exist, one per jsPlumb component type (`system`/`map (jsPlumbInstance)`/`connection`/`endpoint`) — routed centrally by `getContextMenuConfig(component)` (`instanceof` checks). There is **no separate multi-select menu**: `delete_system`'s handler (`systemActions` case `delete_system`) merges the right-clicked system into `mapContainer.getSelectedSystems()` and deletes the union, so multi-delete rides the single-system menu.

### 2.1 Map menu (`renderMapContextMenu`) — right-click empty canvas (`mapContainer.on('contextmenu', ...)`, only when the click target has the map class, i.e. not bubbled from a connection)

| Label | Icon | Action | Hidden/active/disabled logic (`getMapContextMenuConfig`) |
|---|---|---|---|
| add system | `fa-plus` | `System.showNewSystemDialog` at click coords | always |
| select all | `fa-object-ungroup` | `mapElement.selectAllSystems()` | always |
| filter scope ▸ wormhole / stargate / jumpbridge / abyssal | `fa-filter` | toggles a per-scope show/hide filter persisted to IndexedDB (`Util.getLocalStore('map')...filterScopes`), then `MapUtil.filterMapByScopes(map, filterScopes)` | items marked `active` per the persisted `filterScopes` array (multi-select checkbox-style submenu) |
| map ▸ edit map | `fa-edit` | `Util.triggerMenuAction(document, 'ShowMapSettings', {tab: 'edit'})` | always |
| map ▸ map info | `fa-street-view` | `Util.triggerMenuAction(document, 'ShowMapInfo', {tab: 'information'})` | always |
| divider | — | — | — |
| delete systems | `fa-trash` | `$.fn.showDeleteSystemDialog(map, mapElement.getSelectedSystems())` | always (relies on a confirm dialog; no-op if nothing selected) |

### 2.2 System menu (`renderSystemContextMenu`) — right-click a system node

| Label | Icon | Action | Hidden/active/disabled logic (`getSystemContextMenuConfig`) |
|---|---|---|---|
| add system | `fa-plus` | `System.showNewSystemDialog(map, {sourceSystem: system})` — adds a system **connected to** this one | always |
| lock system | `fa-lock` | `system.toggleLockSystem(true)` (single toggle item, not two) | `active` class applied if already locked (single item reflects state, unlike wanderer's two-item Lock/Unlock split) |
| set rally point | `fa-volume-up` | not set → `showRallyPointDialog`; set → `system.setSystemRally(0)` (direct clear, no confirm) | `active` if `system.data('rallyUpdated') > 0` |
| set status ▸ *(dynamic, server-driven `systemStatusData`)* | `fa-tags` per row | `system.setSystemStatus(name)` | submenu built from `Init.systemStatus` (server config); **6** statuses in stock pathfinder: `unknown` / `friendly` / `occupied` / `hostile` / `empty` / `unscanned` (`app/Model/Pathfinder/SystemStatusModel.php`) — **not** 5, and names differ entirely from wanderer's 7 (`unknown/home/friendly/lookingFor/warning/target/dangerous`) |
| find route | `fa-route` | opens a "find route from active system to this one" dialog (`MapUtil.showFindRouteDialog`) | `hidden` if no system on the map currently has the "active" class (i.e. no system is selected as route origin); `disabled` if *this* system itself is the active one |
| select connections | `fa-object-group` | selects all connections touching this system and opens a connection-info panel (`MapUtil.showConnectionInfo`) | always |
| waypoints ▸ set destination / — / add new [start] / add new [end] | `fa-reply` (rotated) | `Util.setDestination(action, 'system', {id, name})` | always; only 3 leaf actions, **no per-character submenu** (pathfinder waypoints are account/pilot-wide, not per-online-character like wanderer) |
| divider | — | — | — |
| delete system(s) | `fa-trash` | merges this system into the current multi-selection and opens a confirm-delete dialog | `hidden` if `system.data('locked') === true` |

Not present anywhere in pathfinder's system menu: Tag (single-letter grid), Labels (bookmark presets), Add/Remove (User) Route hub toggle, zkillboard/Anoikis/Dotlan quick-links, copy-name, Jump Planner (Dotlan capital-jump links), per-station waypoints.

### 2.3 Connection menu (`renderConnectionContextMenu`) — right-click an edge

| Label | Icon | Action | Hidden/active/disabled logic (`getConnectionContextMenuConfig`) |
|---|---|---|---|
| toggle EOL | `fa-hourglass-end` | `MapUtil.toggleConnectionType(connection, 'wh_eol')` — boolean flag, not a lifetime stage picker | `active` if `hasType('wh_eol')`; **hidden** for `abyssal`/`stargate`/`jumpbridge` scope (wormhole-only concept) |
| preserve mass | `fa-exclamation-triangle` | `MapUtil.toggleConnectionType(connection, 'preserve_mass')` — boolean "don't count this jump against mass" flag; **not the same concept** as wanderer's "Save mass" lock | `active` if set; hidden for non-`wh` scopes |
| mass status ▸ stage 1 (fresh) / stage 2 (reduced) / stage 3 (critical) | `fa-reply` rotated, colored dot per stage | `MapUtil.setConnectionMassStatusType(connection, 'wh_' + stage)` | one of the three always `active`; hidden for non-`wh` scopes |
| ship size ▸ S / M / L / XL | `fa-char` (letter glyph, not an icon font) | `MapUtil.setConnectionJumpMassType(connection, action)` | `active` per current size; `disabled` (whole submenu) if `connection.getParameter('sizeLocked')`; hidden for non-`wh` scopes. **4** buckets vs wanderer's **5** (wanderer splits XL into freight/capital) |
| change scope ▸ wormhole / stargate / jumpbridge | `fa-minus-circle`, colored per scope | `bootbox.confirm(...)` then `setConnectionScope(connection, newScope)` — **confirmation dialog required**, unlike wanderer's instant `onChangeType` | current scope's own option is hidden from its own submenu (can't "change to" what it already is); **no "abyssal" destination option** (abyssal connections can't be scope-changed via this menu, and non-abyssal can't become abyssal) |
| divider | — | — | — |
| detach | `fa-unlink` | `bootbox.confirm('Is this connection really gone?', ...)` then `MapUtil.deleteConnections([connection])` — **confirmation dialog required**, unlike wanderer's instant delete | always |

Pathfinder has **4** connection scopes (`wh`/`stargate`/`jumpbridge`/`abyssal`); wanderer's `ConnectionType` enum only has **3** (`wormhole`/`gate`/`bridge`, i.e. no abyssal). Pathfinder's EOL/preserve-mass/mass-status/ship-size/scope-change items are entirely hidden (not just disabled) for non-`wh` scopes; wanderer instead branches the whole item list by `type` (bridge/gate get a 1-2 item minimal menu, wormhole gets the full fast-actions set) — different mechanism, same net effect for bridge/gate, but wanderer has no analog to pathfinder's abyssal-scope minimal menu since abyssal doesn't exist.

### 2.4 Endpoint menu (`renderEndpointContextMenu`) — right-click a jsPlumb connection **endpoint** (anchor point, distinct DOM/model object from the connection itself)

| Label | Icon | Action | Hidden/active/disabled logic |
|---|---|---|---|
| bubbled | `fa-globe` | `endpoint.toggleType('bubble')`, then marks all of that endpoint's connections as changed | `active` if `endpoint.hasType('bubble')` |

This is a 4th, structurally distinct menu because jsPlumb models connection **endpoints** (source/target anchors) separately from the **connection** itself, and right-clicking the anchor dot (vs. the line) fires a different event with a different `component` type (`jsPlumb.Endpoint` vs `jsPlumb.Connection`). Wanderer/reactflow has no equivalent split — reactflow edges don't expose a separately-clickable endpoint object — so there is no reactflow event to hang this off of without custom node/handle work.

---

## 3. Comparison table

Legend: **Both** = concept exists on both sides (naming/mechanism may differ) · **W-only** = wanderer has it, pathfinder doesn't · **PF-only** = pathfinder has it, wanderer doesn't (data-source verdict included).

| # | Item / concept | Classification | Notes |
|---|---|---|---|
| 1 | Add system (empty canvas) | Both | `ContextMenuRoot` "Add System" ↔ PF map-menu "add system" |
| 2 | Add system (from a system, pre-linked) | W-only (different shape) | PF's system-menu "add system" pre-connects the new system to the source; wanderer's only "add system from a system" path is drag-from-node in the map UI, not a context-menu item — out of scope, cosmetic parity gap only |
| 3 | Paste systems/connections (clipboard) | W-only | No pathfinder equivalent; wanderer-specific clone/paste flow (`allowed_paste_for` permission) |
| 4 | Select all systems | PF-only | **Data exists**: reactflow exposes `setNodes`/`addSelectedNodes` and wanderer already has `getSelectedSystems`-equivalent selection state (`onSelectionContextMenu`, `NodeSelectionMouseHandler`). Feasible with existing primitives — no new OutCommand needed, pure client-side selection. Good P5-3 candidate. |
| 5 | Connection-scope filter (wormhole/stargate/jumpbridge/abyssal show-hide, persisted) | PF-only | **No data source**: wanderer has no per-scope local filter state anywhere in `mapInterface` widgets today, and would need a 4th connection "scope" (abyssal doesn't exist — see #17). Net-new feature, not a relocation; out of scope for a straight port. |
| 6 | Map edit / Map info dialog tabs | Both (already merged) | PF splits into two menu items opening different tabs of one settings dialog; wanderer's toolbar "Settings" (`onShowMapSettings`, §1.2) opens the equivalent single dialog. Functional parity already exists via the toolbar, just not as two distinct right-click entries. |
| 7 | Delete system(s) from empty-canvas/selection context | Both (different menu) | PF folds multi-delete into the map + system menus; wanderer has a dedicated `ContextMenuSystemMultiple` "Delete" (§1.5). Same outcome, different architecture — **do not** try to merge these back together in P5-3, wanderer's split is intentional (separate handler file, separate permission surface). |
| 8 | Lock system | Both | PF: 1 toggle item. Wanderer: 2 conditional items (Lock/Unlock), gated by `LOCK_SYSTEM`/`UPDATE_SYSTEM` respectively — **richer**, keep as-is. |
| 9 | Rally point / Ping | Both | PF "set rally point" ↔ wanderer "Ping: RALLY" (§1.3 #10). Wanderer additionally gates to one active ping map-wide and requires `isSubscriptionActive`; PF has no such single-ping-map-wide constraint. Keep wanderer's richer gating. |
| 10 | System status | Both | PF: 6 server-driven statuses (unknown/friendly/occupied/hostile/empty/unscanned). Wanderer: 7 hardcoded statuses (unknown/home/friendly/lookingFor/warning/target/dangerous), see §1.3 #4. **Naming and cardinality differ — this is not a straight relabel**, flag explicitly for P5-2 so nobody assumes a 1:1 status mapping exists. |
| 11 | Find route (from active/selected system) | PF-only | **Partial data source**: wanderer's `RoutesWidget` already computes routes and `ContextMenuSystemInfo` already has a Jump Planner submenu that depends on a `systemIdFrom`, but there is no "mark this system as route origin, then right-click another to find the route" flow from `ContextMenuSystem` today. Would need new client state (an "active system" concept) wired to `RoutesWidget`; moderate effort, not zero. |
| 12 | Select connections (of a system) → open connection-info panel | PF-only | **Partial data source**: wanderer already has a `Connections` info dialog and `selectedConnections` state (`MapWrapper.tsx`), just triggered by double-click on a single edge, not by a "select all edges of this system" context-menu action. Wiring a new handler (`searchConnectionsBySystems`-equivalent doesn't exist yet, would need a small selector) is moderate effort. |
| 13 | Waypoints: Set Destination / Add Waypoint (end) / Add Waypoint (front) | Both | PF: 3 flat actions, account-wide. Wanderer: same 3 actions **× per-online-character breakdown** (`useWaypointMenu`, §1.3 #6) — wanderer is a superset; keep. |
| 14 | Tag (single-letter/digit grid) | W-only | No pathfinder equivalent found anywhere in `contextmenu.js`/`map.js`. Wanderer-specific. |
| 15 | Labels (bookmark presets A/B/C/1/2/3 + custom label dialog) | W-only | No pathfinder equivalent. Wanderer-specific. |
| 16 | Add/Remove Route (hub) & Add/Remove User Route | W-only | No pathfinder context-menu equivalent (pathfinder does have route/hub concepts elsewhere in the app, just not surfaced in this context menu). |
| 17 | Fast-links row (zkillboard / Anoikis / Dotlan / copy name / edit) | W-only | No pathfinder context-menu equivalent (pathfinder likely surfaces similar external links from a system info popover/panel instead of the context menu — not verified, out of scope). |
| 18 | Jump Planner (Dotlan capital-jump deep links) | W-only | `ContextMenuSystemInfo` only (§1.4); no pathfinder equivalent found. |
| 19 | Per-station waypoints | W-only | `ContextMenuSystemInfo` only; no pathfinder equivalent (pathfinder has no "stations along route" concept in this menu). |
| 20 | Delete connection | Both | PF requires a `bootbox.confirm()` dialog; wanderer deletes instantly (`onDeleteConnection`, no confirm). **Behavioral gap**, flag for P5-3: decide whether to add a confirm step or keep instant-delete (current wanderer UX). |
| 21 | Connection "bridge" type + gate/wormhole minimal menus | Both (wanderer is a generalization) | Wanderer branches the *entire* item list by `ConnectionType` (bridge/gate get 1-2 items, wormhole gets full fast-actions) — no direct pathfinder analog since pathfinder branches by hiding individual items within one flat list instead. Net effect is similar for gate/bridge-like minimal menus. |
| 22 | Connection scope: abyssal | PF-only | **No data source**: `ConnectionType` enum (`assets/js/hooks/Mapper/types/connection.ts`) has only `wormhole/gate/bridge`. Adding abyssal would require a new enum value, new `OutCommand` payload shape, and new server-side support — net-new feature, explicitly out of scope for a UI-only port. |
| 23 | EOL toggle (boolean) | Both (wanderer is richer) | PF: boolean flag. Wanderer: `WdLifetimeSelector` 6-stage picker (1H/4H/4.5H/16H/24H/48H) via `TimeStatus` enum — wanderer already generalizes this, no work needed. |
| 24 | Preserve mass (boolean) | W-only-ish / already covered differently | PF's "preserve mass" (don't count this jump against remaining mass budget) is conceptually distinct from wanderer's "Save mass" (`onToggleMassSave`/`updateConnectionLocked`, §1.6 #4), which locks the mass status from auto-decaying rather than exempting the connection from mass accounting. **Not a like-for-like mapping** — don't assume "Save mass" already covers "preserve mass"; flag for product decision if PF's exact semantics are wanted. |
| 25 | Mass status (fresh/reduced/critical) | Both | PF: 3 stages via confirm-less direct click. Wanderer: `WdMassStatusSelector` (Normal/Half/Verge) via `MassState` enum, §1.6 #2 — same cardinality, different labels/order (PF fresh→critical severity order vs wanderer normal→verge). Cosmetic naming diff only. |
| 26 | Ship size (S/M/L/XL) | Both | PF: 4 buckets. Wanderer: 5 buckets (`ShipSizeStatus`: small/medium/large/freight/capital) — wanderer splits PF's "XL" into freight+capital. Wanderer is a superset; keep. |
| 27 | Change connection scope (wh/stargate/jumpbridge) | Both, but W-only for the "change" action itself | Wanderer's "Set as Wormhole"/"Set as Bridge" (§1.6, bridge↔wormhole toggle only) is much narrower than PF's 3-way scope changer with confirm dialog. Wanderer has no gate↔wormhole or gate↔bridge conversion at all. If broader scope-changing is wanted, that's new UI + confirm-dialog UX, not just relocation. |
| 28 | Endpoint "bubbled" toggle | PF-only | **No data source and no wiring point**: reactflow has no separate "endpoint" object/event distinct from the edge itself (see §2.4); `SolarSystemConnection` has no bubble-related field. Would need a new connection field + new `OutCommand` + a custom reactflow edge-handle click handler. Net-new feature, significant effort — treat as out of scope, not a P5-2/P5-3 candidate. |

### Summary counts

Of the 28 rows in §3, classified strictly by the **Classification** column:

- **Both — 13**: #1, 6, 7, 8, 9, 10, 13, 20, 21, 23, 25, 26, 27. Several of these have real mechanism/cardinality differences called out in their notes (e.g. #10 status names/count, #20 confirm-dialog gap, #27 scope breadth) — "Both" means the *concept* exists on both sides, not that the implementations are identical. Treat each row's note as authoritative over the label.
- **W-only — 9**: #2, 3, 14, 15, 16, 17, 18, 19, 24.
- **PF-only — 6**: #4 (select all — has data, cheap), #5 (scope filter — no data), #11 (find route — partial data), #12 (select connections of a system — partial data), #22 (abyssal scope — no data), #28 (endpoint bubble — no data, no reactflow wiring point).

## 4. Notes for P5-2 (system menu rework) and P5-3 (connection/root menu rework)

**For P5-2 (`ContextMenuSystem` / `ContextMenuSystemInfo`):**
- Status submenu: do **not** attempt to reconcile wanderer's 7 statuses with pathfinder's 6 — they're different domains (names and count both differ, row #10). If the goal is visual/structural parity (icon layout, submenu shape), port the *shape*, not the *values*.
- Tag/Labels/Jump-Planner/Per-station-waypoints/fast-links row have zero pathfinder equivalent (rows #14,15,17,18,19) — these are wanderer value-adds, keep them, they are not "leftover cruft to remove for parity."
- `onSystemTemporaryName` is dead code (handler exists, nothing calls it) — worth a decision (wire it up or remove) but is out of scope for this inventory task.
- `ContextMenuSystem` (on-map system) and `ContextMenuSystemInfo` (Routes-widget system, possibly off-map) are intentionally different item sets (§1.3 vs §1.4) — don't merge them into one component.
- "Select all" (row #4) and "find route" (row #11) are the two PF-only items with real feasibility — if P5-2 wants to add net-new items, these are the cheapest.

**For P5-3 (`ContextMenuRoot` / `ContextMenuSystemMultiple` / `ContextMenuConnection`):**
- Wanderer's connection type model (`wormhole/gate/bridge`) has no abyssal (row #22) and no free-form scope-changer (row #27) — if pathfinder-parity for "change scope" is desired, scope that as a separate feature ticket, it's not a menu-relocation.
- Wanderer deletes connections/systems instantly; pathfinder confirms via `bootbox.confirm()` for connection detach and scope-change (row #20, #27). Decide explicitly whether P5-3 should add a confirm step — this is a UX regression risk if skipped silently, not just a visual port.
- "Preserve mass" (row #24) is not the same thing as wanderer's existing "Save mass" lock — don't fold one into the other without a product decision.
- "Select connections of a system" (row #12) has partial data support (`Connections` dialog + `selectedConnections` state already exist) but needs a new selector + a new context-menu entry point; moderate, not trivial.
- Connection-scope filter (row #5) and endpoint "bubbled" (row #28) have **no** data source on the wanderer side at all — do not schedule these for P5-3, they're net-new features masquerading as menu items.
- `ContextMenuConnection`'s branch-by-`ConnectionType` structure (bridge/gate → minimal menu, wormhole → full fast-actions) has no permission gating client-side at all (unlike `ContextMenuRoot`'s Paste and `ContextMenuSystemMultiple`'s Copy, which check `allowed_paste_for`/`allowed_copy_for`) — confirm with backend whether this is intentional before adding new connection actions.
