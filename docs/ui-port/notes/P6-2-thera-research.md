# P6-2 — Thera/Turnur data exposure research (no code changes)

> Investigation only, per `PATHFINDER_UI_PORT_PLAN.md` P6-2. `git status` stays
> clean for this task; P6-3/P6-4 (separate commits) act on the findings below.

## 1. Source modules

- `lib/wanderer_app/server/thera_data_fetcher.ex` — `WandererApp.Server.TheraDataFetcher`
- `lib/wanderer_app/server/turnur_data_fetcher.ex` — `WandererApp.Server.TurnurDataFetcher`

Both are near-identical `GenServer`s started under `WandererApp.Application`
(`lib/wanderer_app/application.ex:142-143`), each fetching EVE-Scout public
signature data for one system name (`"thera"` / `"turnur"`) from
`https://api.eve-scout.com/v2/public/signatures`.

## 2. Refresh cadence

- `@refresh_timeout :timer.minutes(1)` in both fetchers. `handle_continue(:start, ...)`
  schedules the first fetch after 500ms, then `handle_info(:refresh_data, ...)`
  re-schedules itself every 1 minute.
- A `task_ref` guard skips spawning a new fetch task if the previous one is
  still running (no overlap/pileup on a slow EVE-Scout response).
- On success, results replace the cache wholesale (`_cache_items/1` — no merge,
  no history). On failure (non-200, request error, timeout), the cache is left
  untouched (stale-but-present data), only a `Logger.error` is emitted.

**Conclusion for P6-4's "5 minutes idle → auto refresh" acceptance check**: the
widget should poll (or at least refetch on an interval) roughly matching this
1-minute server-side cadence — polling every 60s is a defensible client
interval, not an arbitrary number.

## 3. Cache key and exact stored shape

- Key: the fetcher's own `@name` atom, used directly as the cache key —
  `:thera_data_fetcher` / `:turnur_data_fetcher`.
- Store: `WandererApp.Cache` (`lib/wanderer_app/cache.ex`, a `Nebulex.Cache`
  local adapter — an in-memory global cache, not Cachex, not ETS directly, no
  TTL set on this particular key).
- Stored value shape — a **list of maps**, one per EVE-Scout signature pair:

  ```elixir
  %{
    source_solar_system_id: integer,       # in_system_id from EVE-Scout
    destination_solar_system_id: integer,  # out_system_id from EVE-Scout
    mass_status: 0,                        # ALWAYS 0 — hardcoded, not derived from any EVE-Scout field
    time_status: 0 | 1,                    # 0 = "remaining_hours < 2", 1 = otherwise (coarse, binary)
    ship_size_type: 0 | 1 | 2              # 0=small, 1=medium/large (both map to 1), 2=xlarge
  }
  ```

  Empty list `[]` is cached (not `nil`) when EVE-Scout returns zero signatures.

### Fields that exist on the EVE-Scout response but are **discarded** by `_get_info/1`

The raw EVE-Scout payload (per `/v2/public/signatures`) includes richer fields —
`wh_type` (wormhole type code), `in_signature`/`out_signature` (in-space
designators), exact `remaining_hours`, `completed`/`completed_by`, etc. None of
these survive into the cached map; only the two system ids and three coarse
buckets above are kept. This is a hard limit on how "faithful" the P6-4 widget
can be without touching `thera_data_fetcher.ex`/`turnur_data_fetcher.ex`
(out of scope for this stream — see §5).

## 4. Existing consumption — no frontend exposure today

`get_chain_pairs/1` is the only public reader on either fetcher:

```elixir
def get_chain_pairs(params) do
  case WandererApp.Cache.get(@name) do
    nil -> {:ok, []}
    data ->
      {:ok,
       data
       |> Enum.filter(fn item -> _is_filtered(item, params) end)
       |> Enum.map(fn item -> %{first: item.source_solar_system_id, second: item.destination_solar_system_id} end)}
  end
end
```

It is called from exactly three places, **all backend-only, all for
pathfinding connectivity, none for display**:

1. `lib/wanderer_app/map/map_routes.ex:118-125` — merged into the "Routes"
   widget's link graph when `routes_settings.include_thera == true`.
2. `lib/wanderer_app/map/routes_by.ex:244-250` — same, for the "Routes By" widget.
3. `lib/wanderer_app/route_builder_client.ex:82-93,96-107` — resolves the
   *destination* system ids (via `pick_thera_destination/2` /
   `pick_turnur_destination/2`, which pick whichever side of the pair is
   **not** the Thera/Turnur system itself) to hand to the external route-builder
   service as candidate endpoints.

Critically, `get_chain_pairs/1` **strips `mass_status`/`time_status`/`ship_size_type`
before returning** — even these three internal consumers never see them, only
the bare `{first, second}` id pair. No `handle_ui_event`/`Commands` entry
anywhere in `lib/wanderer_app_web/live/map/` or `assets/js/hooks/Mapper/types/mapHandlers.ts`
references Thera/Turnur at all (confirmed by grep across both trees — the only
frontend-visible trace of Thera/Turnur is the `include_thera` boolean already
in Routes settings, which just toggles whether the two chains listed above are
merged into pathfinding; it carries no per-connection data to the client).

## 5. Verdict: new event is required

The existing cache is read-only, in-memory, and already fed by an external
HTTP fetch — reading it does **not** require any new ESI call (EVE-Scout is
not ESI; it is already being polled by these two fetchers regardless of P6-3).
There is no existing event or command that gets any Thera/Turnur connection
data to the browser. **P6-3 must add a new read-only OutCommand.**

### What the new event can faithfully expose (no fabrication)

Per connection, after picking the "away" system (the side that is *not* the
Thera/Turnur system itself — same technique as
`RouteBuilderClient.pick_thera_destination/2`/`pick_turnur_destination/2`,
i.e. `system_class == 12` for Thera, `solar_system_name` downcased `"turnur"`
for Turnur):

| Real-UI column (§10c) | Available? | Source |
|---|---|---|
| `sec` (colored security number) | Yes | `CachedInfo.get_system_static_info/1` of the away system (`security`) — already-cached static system data, no new ESI call |
| `system` (name) | Yes | same static info (`solar_system_name`) |
| `region` | Yes | same static info (`region_name`) |
| `type` (class badge, e.g. `C2`/`0.9`) | Approximate | same static info (`class_title`) — matches wanderer's existing class-badge convention (reused everywhere else, e.g. `SystemViewStandalone`), but the exact abbreviation shown in the real screenshot (`C12`/`L`/`0.0`) cannot be independently confirmed against wanderer's stored `class_title` strings without a live k-space/WH pair to compare; passed through verbatim rather than reformatted, to avoid inventing a text format that isn't actually what the field contains |
| `수명` (lifetime, e.g. `<9h`/`<4h`) | **Partial only** | Cache only has the coarse binary `time_status` (0 = "<2h", 1 = unknown-but-≥2h). The exact multi-bucket display (`<9h`/`<4h`/`<16h`) is **not reconstructable** from what's cached — showing invented hour buckets would violate the "no fabricated values" rule. P6-4 will show a binary label derived strictly from the known threshold (`< 2h` when `time_status == 0`, a neutral non-numeric "stable" label otherwise) |
| `con.` (code + arrow, e.g. `M6U5 → C12`) | **No** | The wormhole type code (`wh_type` in the raw EVE-Scout payload) is not cached at all — `_get_info/1` in both fetchers never captures it. This column is excluded from P6-4 rather than fabricated |
| `mass_status` (Total mass / gauge) | **No — field is dead data** | The fetcher hardcodes `mass_status: 0` unconditionally (see `_get_info/1`); it is never derived from anything EVE-Scout returns. Exposing it would look like real data but always reads "normal". Excluded from the UI; only `time_status`/`ship_size_type` are genuinely derived from the response |

### Recommended plumbing (implemented in P6-3)

- Read the **raw** cache list directly (`WandererApp.Cache.get(:thera_data_fetcher)`
  / `:turnur_data_fetcher)`), not through `get_chain_pairs/1` — the latter
  discards `time_status`/`ship_size_type`, which the widget needs and which
  `get_chain_pairs/1`'s existing pathfinding callers never needed.
- No changes to `thera_data_fetcher.ex`/`turnur_data_fetcher.ex` — purely a new
  reader on data these processes already collect and cache today.
- New synchronous `get_thera_connections` UI event on `MapRoutesEventHandler`
  (routes is the closest existing domain — it's the only handler that already
  imports Thera/Turnur data today), using the same `{:reply, ..., socket}`
  pattern as the existing `get_connection_info`/`get_passages`/`get_user_hubs`
  handlers (fast, in-memory, no `Task.async` needed).
- Also return the Thera/Turnur system's **own** id (derived the same way, from
  whichever side of a cached pair passes the `system_class == 12` /
  `name == "turnur"` check) alongside the connection list, so the frontend CTA
  ("+ Thera not found on map. Click here to add") can call the existing
  `manual_add_system` command without guessing or hardcoding a numeric system
  id anywhere.

No permission bits beyond `map_loaded?: true` are needed (matches
`get_connection_info`/`get_passages` — read-only, no `user_permissions` check),
and the payload contains only public game data (system ids/names/security/
region) — no tokens, no character/account data.
