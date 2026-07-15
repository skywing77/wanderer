# P5-8 (research) — Node occupant line (`✦ <occupant>`) data path

Investigation only. **No code changes** in this task (diff limited to this note).
Branch `ui-port/wave3-contexts`.

## Question

The live pathfinder node shows an occupant line below the node —
`✦ <occupant>` (real-UI catalog §10d; e.g. the `고양이집` node shows
`Zz Observer zZ` under it, a corp/occupant marker). Can wanderer reproduce this
with its existing system data (custom name / labels / tag), or is separate data
required?

## What data wanderer actually has

### On the system node itself
`SolarSystemRawType` (`types/system.ts`) — the payload every node renders from —
carries: `name` (custom name), `temporary_name`, `description`, `tag`, `labels`,
`status`, `locked`, `linked_sig_eve_id`, `comments_count`. The backend
`MapSystem` Ash resource (`lib/wanderer_app/api/map_system.ex`) has the exact
same set plus geometry/visibility. **There is no occupant / owner / corporation /
alliance attribute anywhere on the system**, front or back.

How each existing text field is already used / whether it can carry an occupant:

| field | current purpose | node rendering | usable as occupant? |
|---|---|---|---|
| `name` (custom_name) | user's custom **system name** | bottom-row `customName` | No — it already *is* the system's displayed name; reusing it collides with naming. |
| `temporary_name` | short temp system name | replaces system name | No — same conflict, and length-limited. |
| `description` | free-text notes | **not rendered on the node** | Only if repurposed + a new render line added; unstructured, and semantically "notes", not occupant. |
| `tag` | single char `A–Z/0–9` | head-row tag badge | No — one character; can't hold a corp/occupant string. |
| `labels` | preset labels `A/B/C/1/2/3` + **one** free-text custom label | preset chips + `labelCustom` bookmark chip | Partially: the custom label is free-text and *is* shown (as a small bookmark chip, not a below-node line). But it is a manual "label", not auto occupant data, and shares the one custom-label slot. |

**Verdict on "existing custom-name/labels/tag":** a faithful occupant line
cannot be reproduced from them without repurposing a field whose meaning
conflicts (name/temp = the system's name; tag = 1 char). The only field that is
free-text *and* not already a name is the custom label — usable as a manual
stand-in, but it is a single shared slot rendered as a chip, not a dedicated
occupant row, and nothing populates it automatically.

### Adjacent data that does carry corp identity (already on the frontend)
Two sources already reach the client and could *derive* an occupant without any
new backend field or event:

1. **Characters in system** — `useSolarSystemNode` already computes
   `charactersInSystem` (online characters whose location is this system), and
   `CharacterTypeRaw` includes `corporation_name` / `corporation_ticker` /
   `alliance_*`. A "most-common corp among present pilots" line is derivable
   purely client-side. Caveat: this is **presence** ("who is here right now"),
   not **ownership/occupancy**, and disappears when pilots leave.
2. **System structures** — the SystemStructures widget parses `owner_name` /
   `owner_ticker` per structure (`SystemStructures/helpers/structureUtils.ts`,
   fields `ownerName`/`ownerTicker`), keyed by system. This is the closest thing
   to "who holds this system", but it is **manually pasted**, lives in the
   structures store (not on the node payload), and would have to be surfaced to
   the node renderer.

## Judgement

- **Cannot** be done with the existing custom-name / labels / tag data as-is:
  those fields are naming/tagging fields; none is a dedicated, auto-populated
  occupant field, and repurposing name/temp/tag conflicts with their meaning.
- **A dedicated persistent occupant** (matching pathfinder's manually-set system
  occupant) requires **separate data**: a new `MapSystem` attribute + a new
  `updateSystem*` event (event-contract addition) + UI. That is a
  backend + contract change — out of scope for this wave (backend edits and
  event-contract changes are disallowed here); it would be a Phase-6-style
  "new field + event" task.
- **A frontend-only *derived* occupant line is feasible without any backend or
  event change**, using data already on the client:
  - cheapest/faithful-ish: render structures' `ownerTicker`/`ownerName` for the
    selected system (real "holder" intel, but manual + needs the structures data
    piped to the node), or
  - simplest: a "top corp among `charactersInSystem`" line (zero new data, but
    presence-derived, not ownership, and live-only).

## Recommendation

Treat the occupant line as a **data/enhancement task, not a straight skin port**:

1. If a line is wanted soon with no backend work → render a **derived** line
   (structures owner preferred over live-presence corp) behind the pathfinder
   theme, as a small below-node row mirroring `✦ <name>`. Frontend-only, no
   event-contract change. Reuses `charactersInSystem` (already in
   `SolarSystemNodeVars`) or the structures store.
2. If a **persistent, user-set occupant** matching pathfinder is wanted → schedule
   a dedicated task that adds a `MapSystem.occupant` (or `occupier_ticker`)
   attribute + `updateSystemOccupant` event + context-menu/edit UI, following the
   plan's §6 "new event" pattern. This is the only path to a true occupant field.

No code was changed for this research task.
