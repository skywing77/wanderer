# P6-9 Header Autopilot / Location Breadcrumb Research

## Decision

**The complete Pathfinder header is not currently implementable.** The current
location and portrait portion is already available to the Mapper frontend, but
the live EVE autopilot waypoint chain is not exposed by Wanderer or by a
readable ESI endpoint in this codebase. Do not implement P6-9 as the observed
`route system chain > current location + portrait` header until the product
accepts either a reduced location-only scope or a server-side waypoint-state
source.

This is deliberately a mixed result rather than treating route-widget data as
an autopilot chain: those routes are Wanderer's calculated routes, not a
character's EVE client waypoints.

## What is already front-end visible

`MapCharactersEventHandler.map_ui_character/1` includes a character's `eve_id`,
name, online state, ship, and `location` with `solar_system_id`, `structure_id`,
and `station_id`. It pushes that shape for both `character_updated` and
`characters_updated`. The current event pattern is already complete:

1. Server events enter `MapEventHandler` through `@map_characters_events`.
2. `MapCharactersEventHandler` converts them to the public `map_event`
   commands `character_updated` / `characters_updated`.
3. `useMapRootHandlers` routes those commands into `useCommandsCharacters`,
   which retains the location on `data.characters`.

`CharacterTypeRaw` declares the same location shape. `system_static_infos` in
the initial map payload includes solar-system, constellation, and region names,
so a selected tracked/main character can display:

`region > constellation > system > current-location marker + portrait`.

The header may use the existing portrait mechanism keyed by `eve_id`; it does
not need an access token or any additional personal field. A location update
already reaches every authorized map client that receives the character event.

## What is missing: the autopilot chain

The only related feature is the write-only `set_autopilot_waypoint` UI event:
`MapRoutesEventHandler` authorizes the current user's listed character and
calls `Character.set_autopilot_waypoint/3`, which sends ESI's
`POST /ui/autopilot/waypoint` with that character's server-side access token.
It returns no waypoint state, stores no chain, and emits no `map_event` with a
chain. A repository search found no GET waypoint API, persisted waypoint list,
or existing command carrying an active autopilot route.

The `routes`, `user_routes`, and `routes_list_by` server events do include
calculated `route.systems` and static system data, but they are scoped to a
requested map system/hub. They are not linked to a character, destination, or
the EVE client's waypoint queue. Reusing them would falsely claim a live
autopilot breadcrumb.

## Required event / data work if full scope is approved later

Following the plan's section 6 pattern, backend work must add a real
authoritative waypoint-state source before a front-end header:

- Add a narrowly scoped read model for a character's waypoint chain (or retain
  the successful writes if product accepts Wanderer-managed waypoints), with
  the map/user ACL checked before returning it.
- Add a reply event such as `get_character_navigation_state`, or a server push
  command such as `character_navigation_updated`; register it in
  `mapHandlers.ts`, route through `MapEventHandler`, and update Mapper root
  state.
- Keep the payload to `{character_eve_id, location, waypoint_system_ids}` plus
  static display names. Never send the access token, station/structure details
  unless intentionally required, or other character-private data.
- Continue to use `character_updated` / `characters_updated` for location
  refreshes. A successful waypoint mutation alone is insufficient because ESI
  supplies no resulting queue for reconciliation.

## Expected size

- **Location-only header:** S. Pathfinder-theme topbar component plus tests;
  uses existing `characters`, `main_character_eve_id`, location, static-info,
  and portrait data. No event-contract change.
- **Faithful full breadcrumb:** M-L. It needs a product decision and an
  authoritative waypoint-state model/API, event-contract addition, ACL and
  payload tests, frontend state, and Pathfinder-only header rendering.

No implementation was made for this research task.
