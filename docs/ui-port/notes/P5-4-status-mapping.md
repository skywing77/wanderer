# P5-4 System Status Colour Mapping (wanderer 7 → pathfinder palette)

Branch `ui-port/wave3-contexts`. Scope: colour only. No event-contract change —
the `updateSystemStatus` OutCommand payload (`{ solar_system_id, value }`, the
numeric `STATUSES` enum) is untouched; wanderer keeps all 7 of its statuses.
This task only decides which **pathfinder colour family** each wanderer status
wears under the pathfinder theme, and where that colour is applied.

## Inputs

- Wanderer statuses (7, hardcoded in `components/map/constants.ts`,
  `STATUSES` enum / `STATUSES_ORDER`): `unknown` (Clear), `home`, `friendly`,
  `lookingFor`, `warning`, `target`, `dangerous`.
- Pathfinder statuses (6, `app/Model/Pathfinder/SystemStatusModel.php`, per P5-1
  inventory §2.2): `unknown`, `friendly`, `occupied`, `hostile`, `empty`,
  `unscanned`.
- Real-UI observation (`REAL-UI-OBSERVATIONS.md` §10d): in the live pathfinder
  client, status is shown as the **node border colour** — red / orange / blue
  families over a default grey. Not a 1:1 rename of wanderer's set (P5-1 row #10
  explicitly flags this).
- Pathfinder palette already present as `--pf-*` tokens in
  `map/styles/pathfinder-theme.scss` (blue `#428bca`, orange `#e28a0d`, red
  `#d9534f`, green `#5cb85c`, teal `#6caead`, indigo `#7986cb`, …).

## Mapping (decision)

Wanderer's 7 statuses are **kept** and each is dressed in a pathfinder colour
family. This is not a 1:1 rename — three wanderer statuses (`home`,
`lookingFor`, `target`) have no pathfinder analog and are given the nearest
distinct family so all 7 stay visually separable.

| wanderer status | meaning | pathfinder analog | family | `--pf-status-*` value |
|---|---|---|---|---|
| `unknown` (Clear) | no status set | `unknown` | none | `transparent` (no border tint) |
| `home` | your home system (wanderer-only) | — | keeps its established lime marker | `var(--eve-solar-system-status-color-home)` |
| `friendly` | friendly | `friendly` | blue | `var(--pf-blue)` |
| `lookingFor` | actively searching (wanderer-only) | ~`unscanned` | teal | `var(--pf-teal-lightest)` |
| `warning` | caution | ~`occupied` | orange | `var(--pf-orange)` |
| `target` | designated target (wanderer-only) | — | indigo (special) | `var(--pf-indigo)` |
| `dangerous` | hostile | `hostile` | red | `var(--pf-red)` |

Rationale for the non-obvious ones:

- **home** — wanderer-specific; pathfinder has no "home" status. It already had a
  distinctive lime marker in the pathfinder theme, so it is left as-is (defined
  in `pathfinder-theme.scss`, `--eve-solar-system-status-color-home`). Switching
  it would have meant editing an existing theme line, and lime already reads as
  "owned/home". `--pf-status-home` simply points at that existing colour so the
  node border and the menu circle stay consistent.
- **lookingFor** → teal, the neutral "scanning/unscanned" family, distinct from
  friendly-blue.
- **warning** → orange, matching pathfinder's `occupied` orange and wanderer's
  own default-theme warning tint.
- **target** → indigo. Pathfinder has no "target"; indigo (the palette's
  "special/C13" hue) keeps it clearly separate from `dangerous`-red while still
  reading as a deliberate designation.
- **dangerous** → red = pathfinder `hostile`.

Pathfinder statuses with no wanderer counterpart (`occupied`, `empty`,
`unscanned` as standalone states) are not introduced — that would be a data /
event-contract change, out of scope. Their palette aliases (`--pf-status-occupied`
/ `-empty` / `-unscanned`) already existed in the theme file and are left in
place (add-only).

## Where the colour is applied

1. **Node border** — `SolarSystemNode/SolarSystemNodeTheme.module.scss`. This
   module is only mounted when `theme === pathfinder` (`getThemeBehavior`), so
   the default theme's node (`SolarSystemNodeDefault`) is untouched. Each
   `.RootCustomNode.eve-system-status-*` gets `border: 1px solid var(--pf-status-*)`
   (including `warning`/`target`/`dangerous`, which previously had only a
   background tint and no border).
2. **Status submenu circle** — the status submenu bolt icons use the
   `eve-system-status-color-*` classes, which read the
   `--eve-solar-system-status-color-*` variables. Under `.pathfinder-theme`
   those variables are re-pointed at the `--pf-status-*` families
   (`pathfinder-theme.scss`). `unknown` uses a `pi-ban` icon (no circle), so it
   needs no colour.

## Single source of truth

The mapping table above is encoded in TS as `PF_STATUS_COLOR_VARS`
(`components/map/constants.ts`) and mirrored by the `--pf-status-*` token
definitions in `pathfinder-theme.scss`. `pfStatusMapping.test.ts` locks the TS
table (completeness over all 7 statuses + exact variable names) so the two can't
silently drift.

## Invariants preserved

- `updateSystemStatus` payload unchanged (colour is presentation only).
- Default theme node + menu render identically (all changes are inside the
  pathfinder-only node module or the `.pathfinder-theme` variable scope).
- `pathfinder-theme.scss` only **adds** variables (existing lines untouched).
