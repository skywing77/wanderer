# P4-9 Signatures/Kills refinement

Scope: `SystemSignatures/` and `WSystemKills/` widget folders only. No
`mapHandlers.ts` or backend event changes — every addition below is derived
client-side from data the frontend already receives.

## 1. Existing feature inventory (not re-implemented)

### SystemSignatures

- **Paste/parse**: `hooks/useSystemSignaturesData.ts` → `parseSignatures` +
  `helpers/getActualSigs.ts` (added/updated/removed diffing). Unsupported-
  language detection banner. Untouched.
- **Link (leads to)**: `SystemSignature.linked_system` (`types/signatures.ts`)
  is already populated by the existing link flow
  (`SignatureLeadsToSelect`/`SystemLinkSignatureDialog`) and already rendered
  inline inside the "Info" column (`renders/renderInfoColumn.tsx:79-89`, a
  `SystemViewStandalone` badge). This inline badge is untouched.
- **Lazy delete + undo**: `hooks/useSignatureUndo.ts`, `SETTINGS_KEYS.
  LAZY_DELETE_SIGNATURES` / `KEEP_LAZY_DELETE` / `DELETION_TIMING`, the
  header's undo button + `z`/`Z` hotkey. Untouched.
- **Sort**: persisted via `SETTINGS_KEYS.SORT_FIELD`/`SORT_ORDER`,
  `DataTable.onSort` → `settingsSignaturesUpdate`. Untouched.
- **Filter**: a full "Filters" tab in `SystemSignatureSettingsDialog.tsx`
  already exposes 13 show/hide flags (`SIGNATURE_SETTINGS.filterFlags`:
  7 `SignatureKind`-based + 6 `SignatureGroup`-based, applied in
  `SystemSignaturesContent.tsx`'s `filteredSignatures` memo). Untouched -
  the new quick filter (gap 2 below) is a convenience layer on top of these
  same flags, not a new filter engine.
- **Real-time refresh**: `useMapEventListener` on `Commands.signaturesUpdated`.
  Untouched.
- **Dual relative time**: "Added" and "Updated" columns already exist and
  already render via the shared `TimeLeft` component
  (`renders/renderAddedTimeLeft.tsx`, `renders/renderUpdatedTimeLeft.tsx`).
  Only "Added" had freshness coloring before this change (see gap 4).
- **A dead "Leads to" column already existed once**: git history shows a
  standalone `field="linked_system" header="Leads To"` column was removed in
  `cb41a335` ("Custom signatures (#37)", Oct 2024) when the Info column
  absorbed the inline badge instead. `renders/renderLinkedSystem.tsx` (added
  later, `8ce9eb99` "Link signature on splash") has been unused dead code
  since - re-wired in gap 3 below instead of writing a new renderer.

### WSystemKills

- Real-time kill list via `hooks/useSystemKills.ts` (`showAllVisible`,
  `sinceHours` = `settingsKills.timeRange`).
- Filters: `showAll`, `whOnly`, `excludedSystems`, `timeRange` (all in
  `KillsWidgetSettings`, `mapRootProvider/types.ts:77-82`), plus
  `SystemKillsSettingsDialog`. Untouched.
- Distinct states already handled: no-subscription, no-system-selected,
  loading, error, empty (`No kills found`), and the populated
  `SystemKillsList` (VirtualScroller). Only the **empty** state changes here
  (gap 5); the other four are untouched.

## 2. Gaps implemented

All five are gated `theme === AvailableThemes.pathfinder` (the same pattern
used by P5-6/P5-7 - `theme === AvailableThemes.pathfinder` in
`components/map/Map.tsx`), so Default's rendering is byte-for-byte unchanged
(V5). The one exception, freshness color's underlying helper generalization,
is explained in 2d.

### a. Signatures header scan progress gauge

`helpers/getScanProgress.ts` (+ `getScanProgress.test.ts`). The signature
payload (`SystemSignature` in `types/signatures.ts`) has **no server-side
probe-strength/percentage field** - EVE's per-signature scan % is a client-side
probe-scanner reading that is never sent to wanderer, so a literal
per-signature "100.0%" cannot be reproduced. What the payload does carry is
`group`/`name`, which the widget already uses (`helpers/getState.ts`) to know
whether a signature is still a raw, unresolved "Cosmic Signature" (state 0) or
has been identified (state > 0) — this is the same signal
`helpers/getActualSigs.ts` already uses to decide whether an incoming paste
upgrades a row. `getScanProgress` aggregates that existing signal across the
non-deleted signatures in the list into `{ scanned, total, percent }`, which is
the closest gauge value that is fully backed by real data. Rendered in
`SystemSignatureHeader.tsx` as a small green-fill bar + `NN%` label, hidden
when there are zero signatures.

### b. `Show [All ▾]` group filter dropdown

`helpers/quickFilter.ts` (+ `quickFilter.test.ts`): `getQuickFilterOptions`,
`getQuickFilterValue`, `applyQuickFilter`. Reuses the existing 13
`SIGNATURE_SETTINGS.filterFlags` keys/state (see §1) rather than adding a
parallel filter mechanism — selecting "All" sets every flag true; selecting a
specific option isolates that one flag; the dropdown's displayed value is
derived from live settings (`all` / a single key / `mixed` when the deeper
settings dialog was used to build an arbitrary combination). Wired into
`SystemSignatureHeader.tsx`, dispatched through the existing
`settingsSignaturesUpdate` setter (no new persistence path).

### c. `leads to` linked signature/system column

`SystemSignaturesContent.tsx` now renders a dedicated "Leads to" column
(pathfinder-only) using the previously dead `renders/renderLinkedSystem.tsx`
against the already-populated `SystemSignature.linked_system` field. The
existing inline badge in the Info column (§1) is left as-is — this is
additive, matching the real client's column layout
(`ID | group | type | description | leads to | created | updated`,
`REAL-UI-OBSERVATIONS.md` §6) without touching the working Info-column
render path. `constants.ts` gained `LEADS_TO_COLUMN_WIDTH` so the Info
column's dynamic width calc (`OTHER_COLUMNS_WIDTH`) accounts for the extra
column only when it's actually rendered.

### d. created/updated freshness color

The "Added" column has always been colored by recency (pre-ui-port,
`helpers/getRowBackgroundColor.ts`/`helpers/rowStyles.ts`, both themes,
unrelated to this task and left untouched). The "Updated" column had no
equivalent. `getSignatureRowClass` gained an optional
`showUpdatedFreshness` parameter (only passed `true` when
`theme === pathfinder`, in `SystemSignaturesContent.tsx`) that reuses the same
`getRowBackgroundColor` thresholds/colors against `updated_at`, targeting a
new `ssc-updated` class instead of `ssc-header` so the two columns don't
collide.

**Implementation note for future maintainers**: `getRowBackgroundColor`
originally built its Tailwind arbitrary-variant class strings with template
interpolation (`` `[&_.${targetClass}]:text-amber-300` ``). Tailwind's JIT
content scanner (`tailwind.config.js` → `content: ['./js/**/*.ts', ...]`) only
detects **complete literal strings** present as-is in the scanned files; it
does not evaluate template interpolation. A templated version would have
compiled and run fine, but Tailwind would silently never generate the CSS for
either target (including the pre-existing `ssc-header` case) once genericized
that way. The fix was to keep both `ssc-header` and `ssc-updated` variants
fully spelled out in a literal lookup table (`FRESHNESS_CLASSES`) and select
between them, so both class strings are present verbatim in the source. This
is testable, and after the production build the corresponding rules were
confirmed present in `priv/static/assets/app.css`.

### e. Kills full-width "No kills" status bar

`WSystemKills.tsx` now renders a full-width green status bar (new
`WSystemKills.module.scss`, `var(--pf-green-dark)`/`var(--pf-green)` tokens
already defined in `components/map/styles/pathfinder-theme.scss`) reading
`No kills found within the last {settingsKills.timeRange}h` — using the
widget's actual configured time range rather than a hardcoded "24h" — only
when: pathfinder theme, kills loaded successfully, and the filtered result is
empty. The other four states (no subscription, no system selected, loading,
error) are untouched, matching `REAL-UI-OBSERVATIONS.md` §7/§10f which only
describes this bar for the "no kills" case.

## 3. Excluded / not possible, with reasoning

- **Per-signature scan strength (%) as seen live in EVE's probe scanner**: no
  such field exists anywhere in `SystemSignature` or in any Commands/OutCommand
  the frontend receives (`types/mapHandlers.ts` unchanged, confirmed no new
  event was needed for any of the 5 gaps above). Approximated with an
  aggregate resolved/total ratio instead (§2a) rather than fabricating a
  number.
- **Extending the quick filter or "Leads to" column to Default theme**: not
  requested, and doing so would change Default's Signatures widget rendering,
  which V5 requires to stay pixel-identical to the Phase 0 baseline. Gated to
  Pathfinder only, consistent with the P5-6/P5-7 precedent.
- **Removing/refactoring the existing inline linked-system badge in the Info
  column**: out of scope - it's an existing, working feature; the new "Leads
  to" column is additive, not a replacement.
- **Toolbar `Filter`/`Search` text box, explicit `select all`/`delete(N)`
  buttons** (visible in the real client's toolbar per §6): not in this task's
  gap list (only scan gauge, quick filter, leads-to column, freshness color,
  and the Kills bar were specified); `select all`/delete already exist as
  hotkeys (`a`, `Backspace`/`Delete`) so the underlying behavior is present,
  just not as toolbar buttons/search box. Left for a future task if wanted.

## 4. Gates (measured on this worktree)

- `npx tsc --noEmit`: 93 pre-existing errors, 0 new (identical diff before/after).
- `npx eslint js/hooks/Mapper --ext .ts,.tsx`: 269 pre-existing problems, 0 new
  (identical diff before/after; two files needed a `--fix` pass for
  line-wrapping only).
- `npx jest`: 12 suites / 63 tests passed (9 suites/44 tests pre-existing + 3
  new suites/19 new tests: `getScanProgress.test.ts`,
  `getRowBackgroundColor.test.ts`, `quickFilter.test.ts`).
- `npm run build` (vite build): succeeds; `app.css` contains generated rules
  for both `ssc-header` and `ssc-updated`.
