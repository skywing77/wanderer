# P2-1 Map Tabs Research

## Decision

- Source the tab list from `WandererApp.Maps.get_available_maps/1`. It applies
  the actor-based `Api.Map.available` query and the repository's ACL precedence:
  ownership or a direct character allow wins before broader corporation or
  alliance blocks are considered.
- Add the filtered list to the existing `init` command. A separate
  `get_user_maps` request would duplicate the query and introduce an avoidable
  loading state. Project only maps whose effective permissions include
  `view_system`, then sort them case-insensitively by name.
- Switch maps with `push_navigate`, not `push_patch`. A map change must destroy
  the current Mapper hook, unsubscribe from the previous map PubSub topic, mount
  a new `MapLive`, and receive a fresh `init` payload.
- Add one client-to-server command, `change_map`. The server must resolve the
  requested slug through a non-raising repository path, convert the returned
  permission bitmask with `Permissions.get_map_permissions/3`, and require a
  non-deleted map with `view_system` permission before reusing the existing
  `{"change_map", slug}` transition path.

## Existing Data and Navigation Paths

| Concern | Existing source | Finding |
|---|---|---|
| Available maps | `lib/wanderer_app/maps.ex:16` | `get_available_maps/1` runs `Api.Map.available` with the current user as actor, then applies blocked-ACL filtering. |
| Existing picker | `lib/wanderer_app_web/live/map/components/map_picker.ex:28` | The LiveComponent loads the same list asynchronously, sorts by name, and exposes `{name, slug}` options. |
| Scope compatibility | `lib/wanderer_app_web/live/maps/maps_live.ex:819` | Modern `scopes` may be `nil` or empty. The existing edit flow falls back to legacy `scope`; the payload projection must apply the same mapping. |
| Picker selection | `lib/wanderer_app_web/live/map/components/map_picker.ex:62` | Selection notifies `MapLive` with the existing `"change_map"` message. |
| Permission lookup | `lib/wanderer_app/repositories/map_repo.ex:29` | `get_by_slug_with_permissions/2` loads ACLs and returns a raw permission bitmask, but currently uses a bang lookup. `get_map_by_slug_safely/1` documents the required non-raising result contract. |
| Permission conversion | `lib/wanderer_app/permissions.ex:64` | `get_map_permissions/3` converts the raw bitmask and grants owner permissions using the current user's character IDs. |
| Map transition | `lib/wanderer_app_web/live/map/map_live.ex:50` | `MapLive` unsubscribes from the current map and calls `push_navigate` for the target slug. |
| Map route | `lib/wanderer_app_web/router.ex:569` | `/:slug` mounts a new `MapLive`. |
| React state | `assets/js/hooks/Mapper/types/mapHandlers.ts:87` | `CommandInit` contains `map_slug`, but no map list or map display name. |
| Initial payload | `lib/wanderer_app_web/live/map/event_handlers/map_core_event_handler.ex:715` | The current map's slug is merged into the existing `init` event. This is the narrowest place to add the filtered list. |

`push_patch` is unsuitable because `MapLive.handle_params/3` only applies the
LiveView action. It does not stop the old map process subscriptions or rebuild
the React mapper state for a different map.

## Proposed Contract for P2-3

The existing `init` payload gains one optional field so older payloads remain
safe during development:

```ts
type AvailableMap = {
  name: string;
  slug: string;
  scopes: ('wormholes' | 'hi' | 'low' | 'null' | 'pochven')[];
};

type CommandInit = {
  // Existing fields omitted.
  available_maps?: AvailableMap[];
};
```

Before projection, preserve a non-empty modern `scopes` list. For `nil` or an
empty list, normalize legacy `scope` exactly as the existing Maps UI does:
`wormholes` → `[wormholes]`, `stargates` → `[hi, low, null]`, `none` → `[]`,
`all` → all five values, and an unknown/missing value → `[wormholes]`. This
keeps the browser contract non-null without trusting obsolete data directly.

The client sends:

```ts
OutCommand.changeMap = 'change_map';
data: { map_slug: string };
```

The core UI-event handler will:

1. Read `current_user` and the current `map_slug` from the socket.
2. Return success without navigation when the requested slug is already active.
3. Resolve the requested slug with a safe repository helper returning
   `{:ok, map}` or `{:error, reason}`. Use the non-bang Ash lookup before
   loading ACLs and permission data; do not call `get_map_by_slug_safely/1`,
   because that legacy helper mutates duplicate slugs during recovery.
4. Convert `map.user_permissions` with
   `Permissions.get_map_permissions(raw_permissions, owner_id, character_ids)`.
5. Require `deleted: false` and `permissions.view_system: true`.
6. On success, send the existing `{"change_map", slug}` message to `MapLive`.
7. On not-found, duplicate, deleted, or denied results, return an error and leave
   the current map mounted.

The server check is authoritative. Hiding unavailable tabs is presentation, not
an access-control boundary. The list may become stale after an ACL change, but
the click-time lookup prevents unauthorized navigation; a later remount supplies
the refreshed list.

## Lifecycle and State Safety

The final transition is:

```text
tab click
  -> change_map UI event
  -> server ACL check
  -> MapLive change_map message
  -> old PubSub unsubscribe
  -> push_navigate /:slug
  -> old Mapper hook unmount
  -> new MapLive and Mapper hook mount
  -> fresh init payload
```

This preserves the existing per-map settings behavior because React receives a
new `map_slug` and reloads the corresponding saved settings after navigation.

## Verification Required in P2-3

- Unit-test map payload projection so only `name`, `slug`, and `scopes` reach the
  browser and names are sorted case-insensitively. Cover modern, `nil`, and
  empty `scopes` inputs plus every legacy `scope` mapping.
- Test accepted, same-map, unknown, duplicate, deleted, and denied `change_map`
  requests in the core event handler.
- Confirm a map without effective `view_system` permission is absent from
  `available_maps`.
- Confirm a direct-character allow or owner match retains access even when the
  user's corporation or alliance has a broader block, matching existing ACL
  precedence.
- Switch between two permitted maps five times and confirm correct systems and
  connections after every fresh `init`.
- Require zero browser errors, server crashes, duplicate subscriptions, and
  React unmount warnings.

## P2-2 Boundary

The static `MapTabs` component should accept `maps`, `activeSlug`, and
`onSelect` props. P2-2 may use fixture props for visual work, but it must not
own fetching or navigation. P2-3 will replace the fixture at the call site
without changing the component contract.
