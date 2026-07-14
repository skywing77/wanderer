# P2-6 Phase 2 Verification

Phase 2 chrome scope: P2-2/P2-3 (MapTabs), P2-4 (two-row pathfinder header),
P2-5 (RightBar actions relocated into the header menu), P2-6 (polish below).
Worker-side gates (V1/V2) ran per task; runtime verification (V4-V6) was
performed in the orchestrator session and is recorded here. Screenshot files
were reviewed live in that session and intentionally not archived.

## V4 — runtime smoke (orchestrator, passed)

- Login -> open map -> switch theme Default <-> Pathfinder -> map-tab switch
  round trip: all functional.
- Header hamburger menu: all 7 items exposed and working, verified explicitly
  for Settings (dialog opens) and Imperial Space toggle (state change persisted
  to localStorage).
- Outside-click closes the menu popup.
- Browser console errors: 0. Server log errors: 0.

## V5 — Default theme regression (passed)

- Code level: both Default-theme chrome branches in `MapRootContent.tsx` and
  the Default `<nav>` branch in `Topbar.tsx` are byte-identical to the
  pre-Phase-2 markup (the pathfinder branch was added in front; nothing inside
  the default paths changed). `RightBar.tsx` has no Phase 2 diff at all.
- Visual level: orchestrator eyeballed Default against the Phase 0 baseline —
  no structural regression.

## V6 — pathfinder visual review (passed)

- Two-row header (actions row + map-tabs row), header menu, and tab styling
  reviewed against the Phase 0-4 pathfinder references; token usage (teal/gray
  ladder, blue accents) judged consistent. Screenshots reviewed live, not
  archived.

## Findings and resolutions

1. **Header brand overlapped the LiveView map picker (fixed in P2-6).**
   The P2-4 Brand block ("W" mark + map name) rendered underneath the
   LiveView-owned top controls (sidebar toggle + map picker + icons), which
   live outside the theme root and overlay the same area. Resolution: Brand
   block removed; the left of the header row is now an empty `HeaderSpacer`
   that keeps the area clear. The map name remains visible via the LiveView
   picker and the active map tab. Follow-up idea (separate task): hide the
   LiveView top controls in the pathfinder theme and let the React header own
   logo/map name — more faithful to plan §3.1, but requires LiveView template
   changes.
2. **ESC did not appear to close the header menu (investigated in P2-6;
   component-level contract verified working).** Deep-dive results:
   - PrimeReact 10.6.5 `Menu` popup closes on ESC by default
     (`closeOnEscape: true`); it registers a document-level keydown handler
     while visible and additionally handles Escape on the focused menu list.
   - Component-level jest verification (real PrimeReact Menu, document-level
     `KeyboardEvent` dispatch): `onHide` fires, the ESC listener detaches, and
     the overlay unmounts after the 100ms react-transition-group exit timeout.
     A regression test now covers the full path
     (`TopbarMenu.test.tsx: closes the popup on Escape`).
   - No Mapper/app code swallows Escape (only `useHotkey`, window-level,
     no `stopPropagation` — and document listeners run before window ones).
   - `closeOnEscape` is now explicit on the Menu as a documented contract.
   - The original runtime observation could not be reproduced at component
     level. If it recurs, capture `document.activeElement` at keypress time
     and check whether another PrimeReact overlay with a higher ESC priority
     (OverlayPanel=600, Password=700 vs Menu=500) is simultaneously visible —
     PrimeReact routes ESC to the single highest-priority visible handler.
     Re-test requested below.
3. **Theme is stored per map, so tabbing to a Default-theme map removes the
   tab bar.** Pre-existing wanderer behavior (map-scoped
   `interfaceSettings`), not a Phase 2 regression. Recorded as a UX
   improvement candidate: globalize the theme setting (or offer a global
   override) in a later task.

## Not verified (manual checklist for the user/orchestrator)

- **Menu gating for unprivileged accounts**: no test account without
  `TRACK_CHARACTER` was available. Unit tests cover the gating logic
  (`TopbarMenu.test.tsx`), but a runtime pass with a restricted account is
  pending: expect only Settings / Imperial Space / Dock menu in the hamburger.
- **Tab-switch stress**: 5+ consecutive map switches (socket stability /
  memory warnings) not exercised in the orchestrator session.
- ~~**ESC re-test in runtime** after this commit (see finding 2)~~ — done, see
  the runtime re-test addendum below.

## Runtime ESC re-test addendum (orchestrator, post-P2-6 build)

Re-tested in the real browser against the P2-6 build (dev bundle rebuilt in
the container). **The bug is real and still reproduces at runtime**, despite
the passing component-level test:

- Opened the hamburger menu; `document.activeElement` was the PrimeReact menu
  list (`ul.p-menu-list`, tabIndex 0) — focus is where it should be.
- ArrowDown navigated the list (`aria-activedescendant` updated, first item
  focused) — so trusted keyboard events do reach PrimeReact's list keydown
  handler.
- Escape (pressed twice, before and after arrow navigation) did not close the
  menu; it stayed mounted for seconds. No other PrimeReact overlay was visible
  (checked `.p-overlaypanel`/`.p-dialog`/`.p-dropdown-panel`/`.p-tooltip`), so
  the ESC-priority single-winner theory does not apply here.
- Conclusion: jsdom/component behavior and real-browser behavior diverge
  inside PrimeReact's ESC handling (suspect: the global ESC registry vs the
  pathfinder theme's custom `appendTo` target set in `MapRootContent.tsx`, or
  PrimeReactContext wiring). Outside-click close works, so impact is minor.
- **Deferred to P5-5 (dialog/overlay polish task)** with these diagnostics;
  do not re-attempt inside Phase 2.

## Gate results for P2-6 (worker session)

- `npx tsc --noEmit`: 93 pre-existing errors, output identical to the Phase 2
  baseline — 0 new.
- `npx eslint js/hooks/Mapper --ext .ts,.tsx`: 269 pre-existing problems,
  output identical — 0 new.
- `yarn build`: success.
- `yarn test`: 4 suites / 24 tests, all passing (topbar suites: 16 tests).
