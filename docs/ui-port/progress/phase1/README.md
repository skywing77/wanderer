# Phase 1 UI Baseline

Phase 1 adds Pathfinder design tokens, an application skin layer, scoped
PrimeReact overrides, and compact widget titlebars. The evidence set was
captured from commits `92f58ef9`, `1f52547d`, `ab6df9b8`, and `6933822c`.

## Reproduction

Use a 1920x1080 viewport at 100% zoom and device scale 1. Open
`/pathfinder-ui-baseline`, select the Pathfinder theme, and preserve the Phase 0
scene: Jita selected, Amarr and Thera visible, two connections, and the original
Info, Signatures, Local, and Routes widget geometry. The eight PNG files in this
directory repeat the Phase 0 capture names and framing.

Before encoding, `#characters` and tooltips were hidden so no character name,
portrait, or account identifier was written to disk. The temporary capture CSS
was removed and the normal asset build completed afterward. The Local widget
shows `Nobody here`.

## Verification

- V1: Vite built 1,848 modules successfully. TypeScript reported the existing
  93 diagnostics; Mapper ESLint reported the existing 212 errors and 63
  warnings. Targeted lint of changed TypeScript found no new issue after
  formatting `SystemStructures`.
- V2 at capture time: Jest stopped before test discovery because the existing
  `cliui`/`string-width` dependency chain raised `ERR_REQUIRE_ESM`. Follow-up
  commit `624192a3` repaired the Yarn Classic dependency graph; the suite now
  passes all eight tests.
- V4: A fresh tab rendered three nodes and four windows with zero browser
  console errors and zero server error or crash lines.
- V5: Default retained its 28px header and existing colors; PrimeReact portals
  returned to `document.body`.
- V6: Pathfinder background, panels, dialog controls, and titlebars rendered as
  scoped styles. Dialog interactions worked; widget drag (-60px) and resize
  (+40px) worked and were restored. Long-title ellipsis semantics remain on
  `data-widget-title`.

The final Phase 1 diff review found no new actionable issues. Known TypeScript
and ESLint failures above remain repository baseline debt rather than Phase 1
regressions; the recorded Jest infrastructure failure has since been resolved.
