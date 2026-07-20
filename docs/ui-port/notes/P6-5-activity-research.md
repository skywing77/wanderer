# P6-5 — System activity (jumps/kills) data: research + backend

## 1. Question

Does wanderer already collect ESI `universe/system_jumps` / `universe/system_kills`
(CCP's hourly, universe-wide ship-jump and ship/NPC/pod-kill aggregate stats)?

## 2. Finding: no — existing kill data is a different, unrelated pipeline

Searched `lib/wanderer_app/esi/api_client.ex` and `lib/wanderer_app/map/map_zkb_data_fetcher.ex`
(and the whole `lib/` tree for `system_jumps`/`system_kills`/`universe/system`).

- `WandererApp.Esi.ApiClient` has **no** function calling `/universe/system_jumps/`
  or `/universe/system_kills/` before this change.
- `WandererApp.Map.ZkbDataFetcher` (the module referenced in the plan as
  `map_zkb_data_fetcher.ex`) polls every 15s and reads **cache entries already
  populated by the separate WandererKills WebSocket service**
  (`zkb:kills:#{solar_system_id}`, `zkb:kills:list:#{solar_system_id}`,
  `zkb:killmail:#{id}`) — this is real-time, per-killmail zkillboard-derived
  data, broadcast to the frontend as `kills_updated` / `detailed_kills_updated`
  and exposed via the existing `get_system_kills` / `get_systems_kills` UI
  events in `MapKillsEventHandler`. It has nothing to do with CCP's ESI
  `universe/system_jumps`/`universe/system_kills` endpoints and requires the
  `wanderer-kills` service + an active map subscription
  (`is_subscription_active?`) to produce detailed data.
- `WandererApp.Api.MapSolarSystemJumps` (`lib/wanderer_app/api/map_solar_system_jumps.ex`)
  is also unrelated: it's an Ash resource recording which **system-id pairs**
  a map's own tracked passages jumped between (`from_solar_system_id` /
  `to_solar_system_id`), used for wanderer's own connection/passage history —
  not CCP's per-system last-hour jump count.

**Decision: implement from scratch**, per the master plan §6 pattern (new ESI
GETs in `api_client.ex` with `@decorate cacheable`, TTL ≥ 1h, new UI event).

## 3. ESI endpoint shape (verified live, 2026-07-16)

Both endpoints were fetched directly to confirm their real response shape
(no official spec page was reachable — `esi.evetech.net/ui` redirects to the
non-API `developers.eveonline.com/api-explorer` SPA):

- `GET /universe/system_jumps/` → JSON array, **one entry per system that had
  jumps in the last hour**, e.g. `{"ship_jumps":13,"system_id":30002264}`.
  **No `system_id` query/path parameter exists** — CCP always returns the
  whole universe (~1000+ systems) in one response.
- `GET /universe/system_kills/` → same shape, `{"npc_kills":178,"pod_kills":0,"ship_kills":0,"system_id":30000274}`.
  Also whole-universe, no per-system filter.
- Both are CCP-cached for roughly an hour (standard ESI `Expires` header
  behavior for these two endpoints) and **systems with zero activity are
  omitted from the list entirely** rather than listed with a `0` value.

This shapes the whole design: since ESI itself cannot be queried per system,
"lazy, per-selected-system" cannot mean "one HTTP call per system" — it has to
mean **fetch-and-cache the whole list once, then look a system up in memory**.
That is a stricter guarantee than a naive per-system cache on each application
node: no matter how many different systems that node serves, at most one real
HTTP call per endpoint happens per local-cache TTL window. `WandererApp.Cache`
uses `Nebulex.Adapters.Local`, so this is not a cluster-wide singleton claim.

## 4. Backend implementation

### `lib/wanderer_app/esi/api_client.ex`

Two new public functions, placed next to the other simple `@decorate
cacheable` GETs (`get_group_info`/`get_type_info`), mimicking their exact
shape:

```elixir
@decorate cacheable(cache: Cache, key: "universe-system-jumps", opts: [ttl: @ttl])
def get_universe_system_jumps(opts \\ []),
  do: do_get("/universe/system_jumps/", opts, @cache_opts)

@decorate cacheable(cache: Cache, key: "universe-system-kills", opts: [ttl: @ttl])
def get_universe_system_kills(opts \\ []),
  do: do_get("/universe/system_kills/", opts, @cache_opts)
```

- `@ttl` is the module's existing `:timer.hours(1)` attribute — satisfies the
  plan's "TTL ≥ 1h" requirement using the same constant every other cached ESI
  call in this file uses.
- The cache key is a **fixed global string**, not per-argument (there is no
  argument to key on — the function takes no system id). This is what gives
  the "one HTTP call serves every system" property from §3.
- `@cache_opts` (`[cache: true]`) is passed through to `do_get/3` exactly like
  the existing functions, enabling the same secondary Cachex/`Expires`-header
  cache layer already used everywhere else in this module — no new caching
  mechanism introduced.

### `lib/wanderer_app_web/live/map/event_handlers/map_kills_event_handler.ex`

New UI event `get_system_activity`, added next to (but implemented separately
from) `get_system_kills`/`get_systems_kills`:

```elixir
def handle_ui_event("get_system_activity", %{"system_id" => sid}, socket) do
  handle_get_system_activity(sid, socket)
end
```

`handle_get_system_activity/2` parses the system id with the module's
existing `parse_id/1` helper, calls `fetch_system_activity/1`, and replies
`%{"system_id" => id, "activity" => %{"ship_jumps" => n, "ship_kills" => n,
"npc_kills" => n, "pod_kills" => n}}` (all integers, defaulting to `0` only
when the system is absent from a successful ESI list — see §3, absence is a
legitimate zero, not an error). `fetch_system_activity/1` calls the two new
`ApiClient` functions and does an in-memory `Enum.find/3` over the returned
list for the requested `system_id`. Before lookup, every record is validated
against its endpoint schema (integer system ID and non-negative integer
counts); if either ESI call fails, the outer shape is unexpected, or any list
record is malformed, the handler returns `%{"error" => "unavailable"}`. The
underlying reason is neither exposed nor misrepresented as zero activity.

**Not folded into `@map_kills_ui_events`.** Routing for
`get_system_kills`/`get_systems_kills` in `map_event_handler.ex` requires
`socket.assigns.is_subscription_active? == true` (wanderer's paid
WandererKills real-time feed gate). `get_system_activity` reads CCP's public,
unauthenticated ESI stats with no per-map operating cost, so it is registered
in its own list, `@map_system_activity_ui_events`, routed to the same
`MapKillsEventHandler.handle_ui_event/3` but **without** the subscription
check — it should work the same on every map regardless of subscription tier
(matches how `get_structures`/`get_system_static_infos` etc. are unrestricted
too). This was a deliberate deviation from "reuse the nearest domain handler
wholesale" — the handler module is reused, the subscription gate is not,
because bundling a free ESI feature behind a paid gate would have been an
accidental side effect of file layout, not a real policy decision.

### `assets/js/hooks/Mapper/types/mapHandlers.ts`

Added `getSystemActivity = 'get_system_activity'` to `OutCommand`, next to
`getSystemKills`/`getSystemsKills`. No `Commands` (server→client push)
addition — this is a plain reply-style event like `get_system_kills`, no
broadcast needed.

## 5. Lazy-fetch guarantee (plan §7 risk: "활동 그래프의 ESI 신규 수집 부하")

- The only caller of `get_universe_system_jumps/1` / `get_universe_system_kills/1`
  is `fetch_system_activity/1`, which only runs inside the `get_system_activity`
  UI event handler.
- That UI event is only sent by the frontend widget (P6-6) when a system is
  selected and the widget is mounted/visible — never as part of map load,
  `init`, or any broadcast path. Loading a map with N systems does not trigger
  N (or any) ESI calls; only actively viewing the activity widget for a
  specific system does.
- Combined with §3's fixed-key caching, the worst case per application node /
  local cache instance is **2 real ESI HTTP calls per cache TTL window (1h)**,
  regardless of how many maps/systems/users that node serves. Multiple nodes
  maintain independent local caches.

## 6. "Recent N-hour" chart vs. what ESI actually provides

The master plan describes P6-6 as "최근 N시간 jumps/kills 바 차트" (recent
N-hour jumps/kills bar chart), referencing pathfinder's original
`system_graph.js`. §3 above establishes that ESI's `system_jumps`/`system_kills`
are **single last-hour snapshots**, not a historical per-hour breakdown —
CCP does not expose system-level jump/kill history at all via ESI. There is
no real data source for a genuine multi-bucket time series here (fabricating
one from a single number, or from repeated polls that would mostly return the
same cached value for up to an hour, would violate the "no fabricated values"
rule already established in `P4-9-signatures-kills.md`).

**Decision:** P6-6 renders the one real snapshot ESI gives us
(`ship_jumps`, `ship_kills`, `npc_kills`, `pod_kills` — all "last 1h" per
CCP's own aggregation window) as a small multi-category bar chart, explicitly
labeled "last 1h" rather than implying a fabricated multi-hour trend. This
keeps every bar backed by a real, freshly-fetched number while still
delivering the "bars + axis + tooltip" widget the plan asks for. See
`P6-6` commit / `ActivityGraph` widget for the implementation.

## 7. Security / privacy check

- Response payload is `{system_id, activity: {ship_jumps, ship_kills,
  npc_kills, pod_kills}}` — all public CCP universe statistics, no character
  name, token, corporation, or account identifier of any kind.
- No new token or credential is introduced; `get_universe_system_jumps/1` and
  `get_universe_system_kills/1` call `do_get/3` exactly like the existing
  unauthenticated ESI GETs (`get_group_info`, `get_type_info`) — no
  `access_token`/auth header path.
- Permission: relies on the same gate as every other per-map UI event —
  `MapLive` only mounts the socket (and assigns `map_id`) after the map ACL
  check at mount time; there is no separate per-event ACL check anywhere else
  in this file (`get_system_kills`/`get_structures` etc. don't do one either),
  so `get_system_activity` copies that existing pattern rather than inventing
  a new one.

## 8. V3 — cache-hit test

See `test/wanderer_app/esi/api_client_activity_test.exs` (new): stubs the ESI
HTTP layer via `Req.Test` (`plug: {Req.Test, name}` passed through the
existing `opts` parameter — no changes needed to `req_options_for_pool/1` or
any other shared code) and asserts that calling
`get_universe_system_jumps/1` / `get_universe_system_kills/1` twice with the
same (no) arguments results in exactly one real HTTP request each, with the
second call served from the Nebulex `@decorate cacheable` cache. Also see
`test/wanderer_app_web/live/map/event_handlers/map_kills_event_handler_activity_test.exs`
for the `handle_ui_event("get_system_activity", ...)` unit test (bare
`%Phoenix.LiveView.Socket{}`, mirroring
`test/unit/map/map_tabs_server_contract_test.exs`'s style — no LiveView test
harness needed since the handler function is called directly).

Gate results (tsc/eslint baseline, `mix format`/`mix compile
--warnings-as-errors`, `mix test`) are recorded in the P6-5 commit message and
in `EXECUTION-PLAN-AND-HANDOFF.md` once the devcontainer run completes.
