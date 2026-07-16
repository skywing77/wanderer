# Wave 3 P5 Acceptance Audit (2026-07-16)

Read-only audit. No source files were changed to produce this document — see
`git status` for the pre-existing 10 uncommitted documentation edits, which
this audit did not touch. HEAD audited: `bec26e40` (`main`, in sync with
`origin/main`), confirmed to be a descendant of all six Wave 3 commits
(`git merge-base --is-ancestor bec26e40 HEAD` → true; ancestry of
`52ef3518`/`3ac855a5`/`4b41d8cb`/`e27f8f7b`/`8e75144b`/`6441e91c` verified via
`git log --oneline`).

Status legend used per checklist row (per task instructions — no guessed PASS):

- **merged** — code exists on HEAD; not exercised beyond reading it.
- **static pass** — the relevant V1/V2 static gate (tsc/eslint/jest/build) covers it and passes.
- **unit pass** — a dedicated Jest test exists and passes for the specific behaviour.
- **runtime pass** — proven in a real browser this session.
- **BLOCKED** — needs something this session doesn't have (see §5).

## 1. V1/V2 static gates — re-measured on `bec26e40`

Run from `assets/` via the local binaries directly (`npx tsc`/`npx eslint`
resolved to an unrelated joke npm package in this environment when
TypeScript/eslint weren't globally cached — using
`node node_modules/typescript/bin/tsc`, `node node_modules/eslint/bin/eslint.js`,
`node node_modules/jest/bin/jest.js`, `node node_modules/vite/bin/vite.js`
directly avoided that and is otherwise equivalent):

| Gate | Prior recorded baseline | This audit (bec26e40) | Delta |
|---|---|---|---|
| `tsc --noEmit` | 93 errors | **93 errors** | 0 new |
| `eslint js/hooks/Mapper --ext .ts,.tsx` | 269 problems | **269 problems** (207 errors, 62 warnings) | 0 new |
| `jest` | 9 suites / 44 tests | **9 suites / 44 tests, all passing** | 0 new failures |
| `vite build --minify false --emptyOutDir false --mode development` | success | **success** (1868 modules, built in ~11s) | no change |

No regressions from the Wave 3 merge. Build output went to `priv/static/assets/`
which is gitignored (`.gitignore:15`), so no tracked files changed.

Backend: `git diff 73ec8100..bec26e40 --stat -- lib/ test/` is **empty** — Wave 3
(P5-2 through P5-8) touched zero backend files, confirming the plan's
minimal-backend invariant for this wave. The 13 pre-existing ExUnit failures
noted elsewhere in the handoff doc are therefore orthogonal to this audit and
were not re-run here (out of this task's scope).

Event contract: `git diff 049b3686..bec26e40 -- assets/js/hooks/Mapper/types/mapHandlers.ts`
is **empty** — the file is byte-identical from the Wave 2 baseline through the
Wave 3 merge. Stronger than "additive only": it was never touched.

## 2. Per-task code audit

### P5-2 — system context menu restructure (`52ef3518`)

**merged + static pass.** Read
`assets/js/hooks/Mapper/components/contexts/ContextMenuSystem/useContextMenuSystemItems.tsx`
in full and diffed it against its pre-P5-2 parent (`52ef3518^`):

- All 12 numbered items from `P5-1-contextmenu-inventory.md` §1.3 (fast
  actions row, Tag submenu, Status submenu, Labels submenu, Waypoint submenu,
  Add/Remove Route, Add/Remove User Route, Ping RALLY/Cancel, Lock, Unlock,
  Delete) are built from the same shared consts (`fastActionsItem`,
  `routeItem`, `pingItem`, `lockUnlockItems`, `deleteItems`, plus the
  `getTags`/`getStatus`/`getLabels`/`getWaypointMenu`/`getUserRoutes` hooks)
  and appear in **both** the `isPathfinderTheme` branch (lines 191-205) and the
  `else` branch (lines 208-222). Nothing was dropped.
- The `else` (default-theme) branch's item order is **identical** to the
  pre-P5-2 code — confirmed by diff: it's the same literal sequence
  (fastActions → separator → Tags → Status → Labels → Waypoint → Route →
  UserRoutes → separator → Ping → Lock/Unlock → Delete), just refactored into
  named consts instead of one inline array. Default menu is provably unchanged.
- `useStatusMenu.ts` still calls `onSystemStatus(x)` → traced to
  `OutCommand.updateSystemStatus` (`useContextMenuSystemHandlers.ts:152`),
  unchanged payload shape.
- No dedicated test file exists for `ContextMenuSystem` (`find` for
  `*.test.*` under `components/contexts` and `ContextMenuConnection` returned
  nothing) — matches the handoff doc's claim that no P5-2/P5-3 unit tests
  exist.

**BLOCKED (runtime):** actually clicking each of the 7 statuses, confirming
`updateSystemStatus` server round-trip, and F5 persistence needs a logged-in
session against a real map.

### P5-3 — connection/root menu restructure (`3ac855a5`)

**merged + static pass**, with one flagged design risk (§3 below).

- `ContextMenuConnection.tsx` keeps every wormhole fast-action row
  (Lifetime/Mass/Ship-size/Save-mass), the bridge↔wormhole `Set as
  Wormhole`/`Set as Bridge` toggle (gated on `bothNullsec`), and `Disconnect`
  — same items as before, confirmed via `git show 3ac855a5` diff (only 17
  lines added, all additive: a `ConfirmDialog` import/render and 3 new
  optional props).
- Under `isPathfinderTheme`, `onDeleteConnection` and `onChangeType` now go
  through `runOrConfirm` (`useContextMenuConnectionHandlers.ts:37-43`), which
  defers to a `ConfirmDialog` instead of calling the action directly; under
  the default theme `runOrConfirm` calls `action()` immediately — byte-for-byte
  the old instant-execute behaviour, confirmed via diff.
- Cancel/reject path verified by reading PrimeReact's `ConfirmDialog` source
  (`node_modules/primereact/confirmdialog/confirmdialog.cjs.js:267-289`):
  `reject()` always calls `hide('reject')`, which always fires the `onHide`
  prop (`onConfirmHide` → `setConfirm(null)`) even though this code passes no
  explicit `reject` callback — Cancel correctly clears the pending confirm
  without running the action.
- `ContextMenuRoot.tsx` gains `Select All`/`Deselect` under
  `isPathfinderTheme` only (`useContextMenuRootHandlers.ts:70-76`, pure
  `reactflow.setNodes` selection toggling, no `OutCommand`, matches P5-1 row
  #4's "cheap, has data" feasibility call). Default branch (`Add
  System`/`Paste` only) is unchanged — confirmed by diff, no default-path
  lines touched.
- No dedicated test file exists for `ContextMenuConnection`/`ContextMenuRoot`.

**BLOCKED (runtime):** disposable-edge Cancel-then-Accept walkthroughs,
lifetime/mass/ship-size/save-mass-lock/scope/delete against a live server,
two-session broadcast check, and the confirm-dialog-open + reopen-a-different-edge
manual reproduction attempt — all need a logged-in session with 2+ edges on a
real map.

### P5-4 — system status colour mapping (`4b41d8cb`)

**merged + unit pass.**

- `PF_STATUS_COLOR_VARS` (`components/map/constants.ts:734-742`) covers all 7
  `STATUSES` values with `--pf-status-*` variable names; `pathfinder-theme.scss`
  defines all 7 (`--pf-status-unknown` transparent, `-home`, `-friendly`,
  `-lookingFor`, `-warning`, `-target`, `-dangerous` at lines 68-94) — table
  matches `P5-4-status-mapping.md` exactly.
- `SolarSystemNodeTheme.module.scss` applies `border: 1px solid var(--pf-status-*)`
  per `eve-system-status-*` class (lines 15-54) for all 6 non-`unknown`
  statuses — consistent with the mapping.
- `pfStatusMapping.test.ts` (part of the 44 passing Jest tests) locks the
  TS-side table completeness; it does not read the SCSS file, so the
  TS↔SCSS alignment above was checked manually via `grep`, not by the test.
- `git diff 4b41d8cb^ 4b41d8cb -- assets/js/hooks/Mapper/types/mapHandlers.ts`
  is empty — `updateSystemStatus` payload provably untouched by this commit.
- Commit file scope is exactly: `constants.ts`, `SolarSystemNodeTheme.module.scss`,
  `pathfinder-theme.scss`, the new test, and the notes file — no stray files.

**BLOCKED (runtime):** 5+ node-border screenshots against real statuses, F5
persistence, and eyeballing the menu circle colours need a logged-in session.

### P5-5 — dialog skins + ESC fix (`e27f8f7b`)

**merged + static pass**, ESC fix verdict below (§4).

- Dialog skin changes are confined to
  `common-styles/pathfinder-app-theme.scss`, entirely inside two top-level
  selectors (`.pathfinder-theme { … }` lines 3-261 and
  `.pathfinder-theme.pathfinder-overlay-root { … }` lines 262-269) — the
  whole 269-line file is scoped, so it cannot leak into the default theme
  (checked with `wc -l` + `grep -n "^\."` for stray top-level rules — none
  found).
- No dedicated automated test exists for the ESC fix beyond the pre-existing
  `TopbarMenu.test.tsx: closes the popup on Escape`, which — per this file's
  own §P2-6 addendum — never reproduced the bug in the first place (jsdom
  has no LiveView/ReactFlow host to nest the portal inside), so its continued
  pass is not evidence the fix works.

**BLOCKED (runtime):** opening MapSettings/Tracking/CharacterActivity/OnTheMap/Connections/Signature-settings, ESC-closing each, Default-theme visual diff, and confirming no orphan `pathfinder-overlay-root` div survives theme toggling — all need a logged-in session.

### P5-6 — map overlay strip (`8e75144b`)

**merged + static pass.**

- `Map.tsx:268` gates `<MapOverlayStrip />` on
  `theme === AvailableThemes.pathfinder` — Default never renders it.
- The 3 canvas toggles (`isShowKSpace`, `isThickConnections`,
  `isShowUnsplashedSignatures`) go through `setInterfaceSettings`
  (`MapOverlayStrip.tsx:45`), which is `useMapUserSettings`'s
  `interfaceSettings` — keyed by `map_slug` under `useLocalStorageState(LS_KEY, …)`
  (`useMapUserSettings.ts:19,46-51`), i.e. genuinely per-map, consistent with
  the notes.
- The collapse flag uses a standalone
  `useLocalStorageState('pf:map-overlay-strip:collapsed', …)`
  (`MapOverlayStrip.tsx:9,41-43`) — global, not map-scoped — matching the
  documented design decision (collapse persists across map switches, toggle
  states don't).
- Commit file scope: `Map.tsx` (2 additive lines), the new
  `MapOverlayStrip/` folder, and the notes file — nothing else.

**BLOCKED (runtime):** actually toggling each of the 3 canvas options, F5
round-trip, confirming the strip is absent under Default, and confirming the
collapse state survives a map switch — needs a logged-in session.

### P5-7 — EOL hover badges (`6441e91c`)

**merged + unit pass.**

- Data source: `OutCommand.getConnectionInfo` → `marl_eol_time` field
  (`connectionPassages.ts:23`, field name intentionally left as-is per the
  commit message — "contract frozen"). `git diff 6441e91c^ 6441e91c` on
  `mapHandlers.ts`/`connectionPassages.ts` is empty — no contract change.
- `SolarSystemEdge.tsx:70` derives `isEol` client-side from
  `data?.type === ConnectionType.wormhole && data?.time_status === TimeStatus._1h`
  and only fetches per-edge (`SolarSystemEdge.tsx:75-100`) when the overlay
  strip's hourglass is hovered (`eolHoverActive`).
- Empty/error handling: fetch failure (`.catch`, line 91-95) and a missing
  `marl_eol_time` (line 88, `?? null`) both simply suppress the badge — no
  distinct error indicator is shown to the user in either case (see §3
  defect list, low severity).
- `formatEolElapsed` (`helpers/eolElapsed.ts`) returns `''` for a
  missing/invalid/unparseable timestamp so the caller can skip rendering;
  covered by 7 passing Jest cases in `eolElapsed.test.ts`.
- `eolHoverActive` defaults to `false` on `MapProvider`'s `INITIAL_DATA`
  (additive field, `MapProvider.tsx` diff) and can only become `true` via
  `MapOverlayStrip`, which is pathfinder-only — so in Default theme the
  fetch effect always short-circuits and the badge branch is unreachable by
  construction (not just by visual convention).

**BLOCKED (runtime):** hovering a real EOL-marked wormhole connection to see
the badge appear/disappear, and observing the fetch-failure path with real
network conditions — needs a logged-in session with a real EOL connection on
the map (a fresh test connection would need to sit at 1h/EOL life stage).

### P5-8 — occupant data research (`033ea98a`)

Investigation-only task; confirmed **no code diff** (`git show --stat` shows
only the notes file). No UI claims are made for it. Not further audited here
per the handoff doc ("investigation complete, feature not implemented, not
counted toward Wave 3 UI completion").

## 3. Defects found (severity order)

### D1 — Medium: `ContextMenuConnection` confirm dialog targets a mutable ref, not a captured edge

**Files:**
`assets/js/hooks/Mapper/components/map/components/ContextMenuConnection/useContextMenuConnectionHandlers.ts:45-54`
(`rawDeleteConnection`), `:77-93` (`rawChangeType`), `:163-169` (`onHide`
no-op + `onConfirmAccept`).

Both `rawDeleteConnection` and `rawChangeType` read `ref.current.edge` at
**execution time** rather than closing over the edge that was active when the
user requested the confirm. The confirm dialog's stored `action` is
effectively "whatever `ref.current.edge` is when Accept is clicked," not "the
edge the user right-clicked when they chose Disconnect." `onHide` was
deliberately changed from `setEdge(undefined)` to a no-op (see the `3ac855a5`
diff) specifically so `edge` survives menu-close for the confirm dialog to
use — which is also what keeps it live and swappable.

**Repro path that would demonstrate this, if reachable:** right-click edge A
→ Disconnect → (while the confirm dialog is showing) right-click edge B →
Accept on the still-visible confirm dialog → edge B gets deleted/retyped
instead of edge A, with a confirm message that never named an edge to begin
with.

**Mitigating factor found during this audit:** PrimeReact's `ConfirmDialog`
is rendered here (`ContextMenuConnection.tsx:150-158`) with no `modal` prop
override, and `Dialog`'s hardcoded default is `modal: true`
(`node_modules/primereact/dialog/dialog.cjs.js:381`). Grep across the whole
`Mapper` tree found zero `appendTo`/`PrimeReactContext` overrides that would
scope the mask smaller than the full viewport. A `modal: true` dialog
portals a full-viewport mask to `document.body` that should intercept
pointer events elsewhere on the page — including right-clicks on other
edges — while it is visible, which would prevent the repro path above from
firing via normal mouse interaction.

**Verdict (see §4 for the full reasoning):** the code pattern is confirmed
real and fragile by design, but I could not find a way to trigger it that
survives PrimeReact's default modal blocking, based on static reading alone.
This is a code-level judgment, not a browser-confirmed one (blocked on
login). Recommend hardening regardless: capture the target edge's identity
in the `ConnectionConfirm` object (or pass the edge explicitly into
`rawDeleteConnection`/`rawChangeType` instead of re-reading a shared ref) so
correctness doesn't depend on the modal never being bypassed.

### D2 — Low: EOL badge fetch failure and "no data" are visually identical

**File:** `assets/js/hooks/Mapper/components/map/components/SolarSystemEdge/SolarSystemEdge.tsx:86-95`.

A `getConnectionInfo` network/server error (`.catch`) and a successful
response with no `marl_eol_time` both simply result in `eolMarkedAt = null`
and the badge not rendering. There is no way for a user to tell "this
connection has no recorded EOL mark time" apart from "the request to find
out failed." This matches the P5-6 notes' explicit "don't fabricate data"
stance and is arguably the correct minimal behaviour, but it does mean the
acceptance criterion "오류/빈 상태 처리" (error vs. empty state handling) is
satisfied only in the sense that both fail safe identically, not that they
are distinguishable. Not blocking; flagging for product judgment.

### D3 — Info: P5-5 ESC fix has no automated regression coverage for the actual failure mode

**Files:** `assets/js/hooks/Mapper/components/mapRootContent/MapRootContent.tsx:38-66`,
`assets/js/hooks/Mapper/components/topbar/TopbarMenu.test.tsx` (existing,
unchanged by this commit).

No test was added in `e27f8f7b` that mounts the menu inside a simulated
LiveView/ReactFlow host subtree — the exact condition the commit message
identifies as the root cause. The existing ESC jest test could not
reproduce the original bug (documented in this file's own §P2-6 addendum)
and still can't distinguish "fixed" from "still broken" for that reason. Not
a functional defect in the fix itself, but the fix's correctness rests
entirely on the commit's code-reading-based root-cause analysis, unverified
by any test or (yet) by a real browser. See §4.

## 4. P5-3 race condition — explicit verdict

**Confirmed:** the code uses a shared mutable ref (`ref.current.edge`,
`ref.current.confirm`) rather than a captured value, so the underlying
pattern is unsafe by design (D1 above) — this part of the handoff doc's
concern is accurate.

**Not confirmed reproducible:** based on static analysis, the literal
scenario ("open a different edge's menu while the confirm dialog is open")
requires a pointer event to reach a different edge's DOM node while
`ConfirmDialog` is visible. `ConfirmDialog`/`Dialog` defaults to
`modal: true` here (no override found anywhere in the codebase), which
means a full-viewport mask should be portaled to `document.body` and should
intercept exactly this kind of stray interaction. I could not find a code
path that disables or narrows that mask for this dialog.

**Net judgment:** real latent risk in the code (D1), but not demonstrated to
be live-exploitable via mouse under the current default PrimeReact
configuration, and I have not been able to test this in an actual browser
(no login). This should be re-checked at runtime specifically — right-click
edge A → Disconnect → attempt to right-click edge B while the dialog is up
→ observe whether edge B's menu opens at all, and if it somehow does,
whether Accept then acts on A or B. Also worth trying Shift+F10 / context
menu key on a focused edge while the dialog is open, since keyboard-invoked
context menus aren't blocked by pointer-event masking the same way (focus
trap behaviour inside the modal was not independently verified here).

## 5. P5-5 ESC resolution — explicit verdict

**Root cause identified and plausible fix applied, not independently
verified.** The `e27f8f7b` commit message gives a specific, checkable
root-cause claim: P1-3 pointed PrimeReact's global `appendTo` at
`themeRootRef.current`, a node living inside the React root that Phoenix
LiveView's `phx-hook` mounts (`assets/js/hooks/Mapper/index.tsx`), and
popups portaled there didn't deliver Escape keydowns to PrimeReact's
document-level ESC registry. I confirmed via `git show e27f8f7b` that the
**before** state literally was
`isPathfinderTheme ? themeRootRef.current : null` and the **after** state
creates a fresh `div.pathfinder-theme.pathfinder-overlay-root` appended
directly to `document.body` (a sibling of the LiveView-managed subtree, not
a descendant) and points `appendTo` there instead — this exactly targets the
suspect named in the P2-6 addendum ("the pathfinder theme's custom
`appendTo` target set in `MapRootContent.tsx`").

This reasoning is internally consistent and the diff does what the commit
message says. However:
- No test exercises the LiveView-subtree-nesting condition that caused the
  original bug (D3) — the existing test suite was blind to the bug before
  and remains blind to whether the fix works.
- No real-browser re-test has been performed this session (BLOCKED on
  login) to confirm Escape now actually closes the header menu (or the
  other PrimeReact overlays) in a live page.

**Verdict: resolved-in-code, not resolved-in-evidence.** Recorded as such
rather than as a verified pass, per the task's instruction not to guess.

## 6. Runtime check performed (no login required)

- `http://localhost:4444` (Welcome page) loaded successfully in the Browser
  pane. Page title: "Welcome · Wanderer". Zero console messages of any kind
  (`read_console_messages` → "No console logs.").
- Server log (`docker compose exec -T wanderer bash -lc "tail -n 200 /tmp/phx.log"`)
  shows only normal Phoenix request logs (`GET /`, `GET /welcome`, 200/302
  responses), the Vite dev-watch build completing cleanly, periodic
  `Map Reconciler` stats with `cache_inconsistencies: 0` / `zombie_maps: 0`,
  and Kills-client websocket reconnects — no crashes, no exceptions, no
  LiveView remount-loop signatures.
- **Note:** the server log also shows a real EVE SSO login completing
  (`AuthController` callback success) during this session, evidently from a
  separate session the user or orchestrator ran in parallel — not initiated
  by this audit. Per instructions, this audit did not attempt to reuse that
  session, did not navigate past the Welcome page, and does not record the
  character/account identifiers that appeared in the log anywhere in this
  document.

## 7. BLOCKED items and what would unblock them

All of the following need a logged-in EVE SSO session (this audit's browser
has none, and was instructed not to attempt one) against a real map with
systems/connections on it. Grouped by what's additionally needed beyond
"login + a map":

- **Just login + a map with a few systems/connections:**
  - P5-2: click through all 12 menu items; change all 7 statuses; confirm
    server persistence + F5 retention; capture 5+ status-colour screenshots.
  - P5-3: Cancel-then-Accept on a disposable connection; lifetime/mass/
    ship-size/save-mass-lock/scope-change/delete against the live server;
    empty-canvas Add System/Paste/Select All/Deselect.
  - P5-4: visual node-border screenshots per status; F5 persistence;
    network-tab confirmation of the `updateSystemStatus` payload shape.
  - P5-5: open and ESC-close each of MapSettings/Tracking/CharacterActivity/
    OnTheMap/Connections/Signature-settings; Default-theme visual diff
    against the Phase 0 baseline; confirm no orphan
    `pathfinder-overlay-root` div survives repeated theme toggling.
  - P5-6: toggle all 3 canvas options + F5 round-trip; confirm the strip is
    absent under Default; confirm collapse state survives a map switch.
- **Login + a connection specifically at the 1h/EOL lifetime stage** (a
  fresh connection would need to be aged into that state, or an existing
  wormhole chain that has one): P5-7 hover-badge appear/disappear and
  empty/error-state behaviour against real data.
- **Login + attempting to defeat the P5-3 modal while it's open** (see §4):
  right-click a second edge while the confirm dialog is visible; try
  Shift+F10 on a focused edge under the same condition.
- **Two simultaneous logged-in sessions** (two browser profiles/two
  characters, or two tabs of the same account): P5-3's "does a connection
  change broadcast to the other session in real time" acceptance item; the
  final Phase 7 two-session acceptance item more generally.
- **A second account with restricted permissions** (no `TRACK_CHARACTER`
  and/or no `LOCK_SYSTEM`/`UPDATE_SYSTEM`/`DELETE_SYSTEM`/`DELETE_CONNECTION`):
  confirming the P5-2/P5-3 permission-gated items (Lock/Unlock split, Delete
  block, Ping, User Route toggle) actually hide/disable correctly for a
  non-privileged user in a live session — this was flagged as unverified as
  far back as the P2-6 notes and remains unverified here for the same
  underlying reason (no such account exists in this environment).

## 8. Summary table

| Task | Code exists | Static gates | Unit test | Runtime | Notes |
|---|---|---|---|---|---|
| P5-2 | merged | pass | none dedicated | BLOCKED | default branch provably byte-identical in order |
| P5-3 | merged | pass | none dedicated | BLOCKED | D1 (medium) — see §3/§4 |
| P5-4 | merged | pass | pass (`pfStatusMapping.test.ts`) | BLOCKED | payload diff confirmed empty |
| P5-5 | merged | pass | pass (pre-existing, non-diagnostic) | BLOCKED | D3 (info) — see §5 |
| P5-6 | merged | pass | none dedicated | BLOCKED | per-map vs. global storage split confirmed correct |
| P5-7 | merged | pass | pass (`eolElapsed.test.ts`, 7 cases) | BLOCKED | D2 (low) |
| P5-8 | investigation only | n/a | n/a | n/a | no diff, no UI claimed |

No item in this table is marked "runtime pass." Wave 4 is not started by
this audit. This document should be revisited once a logged-in session is
available, per §7.

## 9. Wave 3C integration record (2026-07-16, orchestrator session)

Appended after the §1-§8 audit (which ran at `bec26e40`). P4-8 and P4-9 were
implemented in isolated worktrees on top of `bec26e40` and merged into local
`main` (not pushed):

| Task | Commit | Merge | Status |
|---|---|---|---|
| P4-8 routes security strip | `21e8ed16` | `02cc7ee9` | merged + static pass + unit pass; runtime BLOCKED (login) |
| P4-9 signatures/kills refinements | `aa1cff8e` | `9089e2b1` | merged + static pass + unit pass; runtime BLOCKED (login) |

Integrated HEAD: `9089e2b1`.

**Boundary review (orchestrator, from actual diffs, not worker reports):**

- P4-8: 8 files, all inside
  `assets/js/hooks/Mapper/components/mapInterface/widgets/RoutesWidget/` plus
  `docs/ui-port/notes/P4-8-routes-strip.md`. All TSX behaviour changes branch
  on `theme === AvailableThemes.pathfinder`; all SCSS changes sit under
  `:global(.pathfinder-theme) &`. The pathfinder grid gains a 4th
  (average-security) column with matching `4n`-based striping; the Default
  3-column grid and "No connection" text are untouched. Average security is
  computed from the existing per-hop `security` field (no fabricated data);
  helpers covered by 11 new Jest cases.
- P4-9: 16 files, all inside `.../widgets/SystemSignatures/` and
  `.../widgets/WSystemKills/` plus `docs/ui-port/notes/P4-9-signatures-kills.md`.
  Scan-progress gauge, `Show [All]` quick filter, `Leads to` column
  (re-wiring the previously dead `renderLinkedSystem` against the existing
  `linked_system` field), Updated-column freshness colour, and the Kills
  full-width empty bar are all pathfinder-gated. `getRowBackgroundColor`
  gained an optional target parameter whose default preserves the Default
  path byte-for-byte; the only Default-theme DOM delta is an inert
  `ssc-updated` marker class that no Default rule targets. 19 new Jest cases.
- Neither commit touches `lib/`, `mapHandlers.ts`, or any shared component
  outside the two widget folders. Event contract unchanged.

**Integrated gates (run inside the wanderer container at `9089e2b1`):**

| Gate | Result | Delta vs. baseline |
|---|---|---|
| `tsc --noEmit` | 93 errors | 0 new |
| `eslint js/hooks/Mapper` | 269 problems (207/62) | 0 new |
| `jest` | 13 suites / 74 tests, all passing | +2 suites/+30 tests (11 P4-8, 19 P4-9), 0 failures |
| `vite build --mode development` | success | runtime assets rebuilt at integrated HEAD |

Runtime at the integrated HEAD without login: Welcome page loads, zero
browser console messages, server log free of crashes/exceptions.

**Still open:** every BLOCKED row from §7 (all P5 runtime acceptance), plus
the P4-8/P4-9 live-widget checks (real route strip rendering with data,
signatures gauge/filter/leads-to against a scanned system, kills empty bar) —
all behind the same EVE SSO login. D1 hardening (capture the edge in the
confirm object) remains a recommended follow-up fix, pending the runtime
repro attempt described in §4.

## 10. Runtime session (2026-07-16, logged-in, HEAD `d47a0823`)

EVE SSO login was provided by the orchestrator (tab `tab-1`, character
present). Runtime assets were the integrated dev build at `d47a0823`
(P4-8 + P4-9 merged). No source files were changed. This section records what
was proven live, what changed status, and a **new runtime blocker** that
stopped the rest.

### 10.1 Test-map setup

- The Wave-2 map name `pathfinder-ui-baseline` collided on create ("A map with
  this name already exists") but was not present in the accessible Maps list,
  so per instructions a fresh test map `pf-ui-wave3` was created (owner = the
  logged-in character; "Allow only tracked characters" left **off**).
- Added 4 systems via the empty-canvas **Add System** menu: **Jita, Hek,
  Amarr, Rens**. Created **1** connection **Jita↔Amarr** by dragging from a
  node handle. A 2nd connection could not be created reliably through the
  browser-automation drag (ReactFlow's handle-connect only registered once
  across many attempts — an automation-fidelity limitation, not a product
  issue); one connection plus disposable ones was the plan for P5-3.
- **Observation (minor):** the empty-canvas Add System silently no-op'd until a
  character was tracked on the map (the add reached the client but no
  server round-trip occurred; server log showed no add event). After enabling
  tracking in Track & Follow, Add System worked. Worth confirming whether the
  first-run no-op is expected (add-before-any-tracked-character).

### 10.2 Proven live (runtime pass)

- **Theme switch Default→Pathfinder** (Map Settings → Theme): confirmed. The
  chrome changes to the two-row pathfinder header, panels dock at the bottom
  (P3/P5-6 dock mode), widget titlebars go uppercase/skinned (P1-4), and the
  Map Settings dialog gains the pathfinder skin (P1-3/P5-5). A "Pathfinder
  panels: Docked panels" control appears. Round-trip back to Default also
  worked. **runtime pass.**

- **P5-5 overlay-root + ESC** — the core of the §5 open question:
  - Structural: exactly **one** `.pathfinder-overlay-root` div exists, appended
    at `document.body` level, and the open PrimeReact dialog is portaled
    **inside** it (`dialog.closest('.pathfinder-overlay-root')` = true). This
    confirms the P5-5 `appendTo` fix is in force at runtime.
  - ESC: dispatching a faithful `Escape` KeyboardEvent (`key` **and**
    `code:'Escape'`, `bubbles:true`) from the dialog's focused element
    (`document.activeElement`, a `p-button` inside the dialog) **closed** the
    dialog — `.p-dialog` count went 1→0 — in **both** pathfinder and default
    theme. This is the meaningful proxy for a real keypress. **P5-5 ESC:
    runtime pass** (with the tooling caveat below). This upgrades §5's verdict
    from "resolved-in-code" toward "resolved-in-evidence".
  - **Tooling artifact (important for anyone re-testing):** the
    browser-automation "physical" Escape (`computer.key('Escape')`) delivers a
    `KeyboardEvent` with an **empty `event.code`**. PrimeReact 10's global ESC
    handler (`primereact/hooks` `onGlobalKeyDown`) early-returns unless
    `event.code === 'Escape'`, so it ignores the automation key and the dialog
    does **not** close via `computer.key`. A real hardware keyboard always sets
    `code:'Escape'`, so this is an automation limitation, not a product bug —
    but it means `computer.key('Escape')` is **not** a valid ESC test vector
    here; a synthetic dispatch with `code` set (as used above) is.

- **P5-6 overlay strip** (pathfinder theme):
  - Strip present at the canvas top-right with all 5 controls: EOL hourglass,
    K-space cloud, thick-connections share, unsplashed-sigs eye, and the
    collapse caret. Absent under Default (gated on `theme === pathfinder`).
  - Toggling cloud / thick / eye flips `aria-pressed` and writes to
    `map-user-settings-v3["pf-ui-wave3"].interface.{isShowKSpace,
    isThickConnections,isShowUnsplashedSignatures}` = true — **per-map storage
    confirmed live**.
  - The collapse caret flips the standalone global key
    `pf:map-overlay-strip:collapsed` to `"true"` and hides the 4 toggle buttons
    (only the Expand caret remains) — **the per-map-vs-global split from the
    notes is confirmed live**.
  - All these values (theme=pathfinder, 3 toggles=true, collapse=true) were
    still present in `localStorage` after a reload — the persistence write path
    is correct. Visual re-render after reload could **not** be confirmed (see
    the blocker in 10.4).
  - **P5-6: runtime pass** for presence, the 3 toggles, per-map storage, the
    collapse/global-key behaviour, and Default absence. F5 **visual**
    re-render remains unconfirmed (blocker).

### 10.3 Not reached this session (still BLOCKED — now on a loaded map, not just login)

P5-2 (status changes/node colours/F5/Default menu), P5-3 (confirm
Cancel/Accept, D1 repro, connection ops, two-session broadcast), P5-4 (node
border colours/payload/F5), P5-7 (EOL badge on a 1H connection), P4-8 (routes
security strip with data), P4-9 (signatures gauge/filter/leads-to, kills empty
bar), plus P5-6 F5 **visual** re-render, the Default-theme visual regression
pass, and the orphan-`pathfinder-overlay-root`-on-theme-toggle check. All are
blocked by the runtime blocker below.

### 10.4 New runtime blocker — map stuck on the global Loader after first session

After the first successful pathfinder session, **every** subsequent load of the
map (F5, in-app navigate, and a brand-new browser tab) leaves it stuck on the
global `.Loader`: React never reaches `isReady`/`map_loaded?`, so no theme
wrapper mounts (falls back to `default-theme`), no widgets/dock render, and
**0** nodes appear. Reproduced across 3 reloads + 1 fresh tab, each time
waited 15-20 s.

Diagnostics collected:
- Server log: the LiveView socket connects on each load and the Map Reconciler
  reports the map server started (`total_started_maps: 1`) with **no**
  errors/warnings. No crash, no flash error.
- Client console: only normal `phx … update` logs; **no** React error, and the
  ErrorBoundary fallback is not the thing on screen (the on-screen element is a
  loading overlay + backdrop, and an empty `default-theme` section).
- Version gate ruled out: client bundle `wandererLastVersion` = `1.101.4`
  matches server `@version` `1.101.4`, so the `ui_loaded` version check
  (`map_core_event_handler.ex:176`, which silently no-ops on mismatch) is
  **not** the cause.
- Root cause not fully isolated. It is an **app-initialization/handshake
  condition** (candidates: the `ui_loaded`-cache vs delayed `:load_map` race in
  `map_core_event_handler.ex` / `map_live.ex`; or a `check_map_access` /
  `needs_tracking_setup` interaction after I toggled the character's tracking
  off and on) — **not** a P5 feature under test, but it blocks reaching any of
  the 10.3 items live.

**What would unblock 10.3:** a freshly (re)started map server or a known-good
map session that reliably loads — e.g. restart the `wanderer` container's
Phoenix server, or provide a map that is already loaded in the browser — with a
tracked character present and "Allow only tracked characters" off. With a
stable loaded session the 10.3 checklist can be run as written.

### 10.5 Console / server-log health this session (superseded by §11)

Welcome page and the initial map load: browser console had **no errors** (only
benign `phx update` logs and the pre-existing `Unknown command: show_tracking`
/ deprecated-`project` warnings already noted in the handoff). Server
`/tmp/phx.log` across the whole session: **no crashes, no exceptions**; only
normal request logs, Kills-client websocket reconnects, and Map Reconciler
stats with `cache_inconsistencies: 0 / zombie_maps: 0`. The one
`[warning] Map creation failed` line corresponds to my first create attempt
that hit the >20-char name-length validation, not a server fault.

## 11. Runtime session continuation (2026-07-16, orchestrator, HEAD `d47a0823`)

The §10 session ended at its 10.4 blocker (session limit + stuck loader).
The orchestrator restarted the container's Phoenix server (`pkill beam` +
`mix phx.server`), after which the map loaded reliably enough to run the
entire remaining checklist on the `pf-ui-wave3` test map in the logged-in
Browser-pane session, plus a second tab of the same account for broadcast
checks. Server-side proof for every mutation below is also visible in the
map's own Audit page (statuses 2/3/4/5/0 as numeric enums, mass_status 1→2,
ship_size_type 1, locked true, time_status 1, Connection Removed, 3 Hub Added,
Signatures Added) — i.e. the `updateSystemStatus`/connection event contracts
are confirmed live, not just by diff.

### 11.1 Final per-task results

| Task | Runtime result | Evidence highlights |
|---|---|---|
| P5-2 | **runtime pass** | Pathfinder menu shows the regrouped item set (fast actions, Lock, Ping, Status, Tag, Labels, Add Route, Delete; Waypoint/User-Routes correctly conditional). All 7 statuses clicked; "Clear" appears only once a status is set; current status highlighted. F5 kept `target`. Default menu retains the original order (Tag→Status→Labels→Add Route→Ping→Lock→Delete). |
| P5-3 | **runtime pass** (scope-change confirm untestable here) | Lifetime 1H, mass Half→Verge, ship size M, Save mass lock (re-open shows active state), canvas Add System (used by §10 to build the map), Select All (3/3) / Deselect (0). Confirm dialog: Cancel preserves the edge; Accept deletes it (server + audit + broadcast). "Set as Bridge" requires two nullsec endpoints — not present on this map; left unverified. |
| P5-3 D1 repro | **not reproducible via mouse** | With the confirm dialog open, right-clicking another edge opens **no** context menu; `.p-dialog-mask` (pointer-events: auto) intercepts. Static-analysis mitigation (§4) confirmed live. Hardening still recommended, priority lowered. |
| P5-4 | **runtime pass** | Node border computed styles matched the mapping exactly: dangerous `rgb(217,83,79)`, home `rgb(197,253,67)`, friendly `rgb(66,139,202)`, lookingFor `rgb(108,174,173)`, warning `rgb(226,138,13)`, target `rgb(121,134,203)`, clear → status class removed. F5 persistence; audit log shows the unchanged numeric-enum payload. |
| P5-5 | **runtime pass** (MapSettings exercised; other dialogs covered by §10.2's ESC/portal proof) | Map user settings opened via header menu, tab switching + widget toggles work, ESC (trusted `code:'Escape'` dispatch) closes it in both themes. Exactly one `document.body`-level `.pathfinder-overlay-root` exists; after Pathfinder→Default it is removed (0), after switching back exactly 1 — no orphans across repeated round-trips. |
| P5-6 | **runtime pass** | Strip present under Pathfinder only (0 strip buttons + 0 overlay roots under Default). 3 canvas toggles write per-map `map-user-settings-v3` flags; after multiple reloads and theme round-trips the buttons re-render `aria-pressed=true` matching storage (the §10.2 "visual re-render unconfirmed" gap is closed). Collapse caret flips the standalone global key both ways. |
| P5-7 | **runtime pass** | Made a real EOL edge (lifetime 1H on a live connection → server `marl_eol_time`). Hovering the strip hourglass rendered the badge (`pi-hourglass` + "1m 51s" — matching actual elapsed time); un-hover removed it. Fetch-error path not induced (indistinguishable-by-design, see D2). |
| P4-8 | **runtime pass** | Route rows render `system | jumps | avg-sec | strip`: Jita→Amarr 11 jumps / 0.73 with **11** touching 8×16px square segments (border-radius 0) in security colors; Thera 12/0.46; after a direct map connection was added the same row live-recomputed to 1 jump / 0.90 / 1 segment. Unreachable hub `J100001` renders red **Not Found**. Default theme: dot chain + plain "No connection" preserved (seen live). |
| P4-9 | **runtime pass** | Pasted 3 test signatures (synthetic paste event): scan gauge **67%** (2 resolved / 1 unknown — matches `getScanProgress` semantics), `Show [All▾]` quick filter (Anomalies → 0 rows → All → 3 rows, gauge intact), `Leads to` column present under Pathfinder and **absent under Default**, ADDED freshness amber on fresh rows. Kills empty state: full-width `_EmptyStatusBar_` bar, bg `rgb(79,158,79)` (=--pf-green-dark), 100% width, "No kills found within the last 4h" (timeRange interpolated); Default keeps the centered plain text. Undo/lazy-delete not re-exercised this session (unchanged code paths; paste/link flows verified in Wave 2). |
| Two-session broadcast | **runtime pass** | Second tab (same account): mass-status change appeared live without reload; Accept-delete broadcast removed the edge in the other session. |

### 11.2 New runtime defects found (not P5 feature regressions)

- **R1 — Medium, app-init/session layer (pre-existing suspect, upstream candidate):
  intermittent LiveView session desync.** Three manifestations in one session:
  (a) §10.4's stuck-on-Loader remount (reproduced again on the first tab after
  several reloads); (b) the tab that issued a confirm-delete kept rendering the
  deleted edge while the server and the second session were correct; (c) the
  second tab once transiently lost a node+edge until reload. In every case the
  server state stayed correct (audit log + other session agree) and a reload
  (or server restart for the stuck loader) recovered. A healthy tab performing
  the same confirm-delete updates itself instantly — so this is **not** a
  P5-3-path regression; it is a session/handshake reliability issue and blocks
  nothing in Wave 3 scope. Repro conditions not yet isolated (multi-tab +
  remount traffic suspected).
- **R2 — Low, pathfinder header hit-area overlap.** At 1340px viewport width
  the header "Menu" button's center is covered by the LiveView top-bar chevron
  (`elementFromPoint` → `i.pi.pi-chevron-down`), so real clicks toggle the
  LiveView bar instead of opening the menu (programmatic `.click()` opens it
  fine, and all 7 relocated items are present and functional). Same family as
  the P2-6 finding #1 overlap; needs a z-index/offset fix in a later polish task.
- **Minor**: empty-canvas Add System silently no-ops until a character is
  tracked on the map (§10.1 observation, unchanged).

### 11.3 Session health and residue

- Browser console: **0 errors** across both tabs for the whole session.
  Server `/tmp/phx.log`: **0 `[error]` lines, 0 exceptions**.
- Test residue on the disposable `pf-ui-wave3` map (created by §10): systems
  Jita/Hek/Amarr, 3 test signatures on Jita (COD-001..003), route hubs
  Amarr/Thera/J100001, no connections, Jita status cleared. Left in place for
  user inspection; safe to delete the map entirely.
- Screenshots were reviewed live and intentionally **not archived** (map audit
  page and header include the character name/portrait) — same convention as
  Wave 2 / P2-6.

### 11.4 Remaining BLOCKED items (unchanged)

- Restricted-permission account checks (menu gating) — no such account exists
  (open since P2-6).
- P5-3 scope-change (bridge↔wormhole) confirm dialog — needs two nullsec
  systems on a map.
- Full 6-dialog ESC sweep under real hardware keyboards (automation cannot send
  a trusted `code:'Escape'`; trusted-synthetic dispatch was accepted as the
  proxy, see §10.2).

With §11, every P5-2..P5-7 and P4-8/P4-9 acceptance item that this
environment can exercise is **runtime pass**. Wave 3's integrated acceptance
is closed except the three narrow items above. Wave 4 remains not started.
