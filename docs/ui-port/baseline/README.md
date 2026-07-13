# UI Port Runtime Baseline

Phase 0 runtime baseline captured on 2026-07-13 (Asia/Seoul) from commit
`d6cffb5d13f3a94c8648dcfa7f7c67432557a88b` on
`codex/pathfinder-ui-port`.

## Environment

| Component | Baseline |
| --- | --- |
| Host | Windows 11, Docker Desktop with WSL2 backend |
| Docker Engine / Compose | 29.6.1 / v5.2.0 |
| Container image | `elixir:1.17.3-otp-26` |
| Erlang / Elixir | OTP 26 (ERTS 14.2.5.15) / 1.17.3 |
| Node.js / Yarn | 18.20.8 / 1.22.22 |
| Browser | Codex In-app Browser |
| Application | `http://localhost:4444` |

`docker compose config --quiet`, image build, service startup, and two
consecutive `.devcontainer/setup.sh` runs exited successfully. The second setup
run reused installed dependencies and reported migrations already up. Static
EVE data was loaded with `mix run priv/repo/seeds.exs` before map creation.

## Runtime Verification

Phoenix served the map through Bandit on port 4444. EVE login, character
selection, map creation, and map re-entry succeeded. A clean 1920x1080 browser
tab reported zero console errors and warnings; the server reported zero request
exceptions and crashes. The optional WandererKills integration is disabled in
the untracked local `.env`. Missing custom-route configuration now uses the
existing EVE fallback without logging a malformed-URL error.

## Reproducible Map Scene

The requested name exceeded the application's 20-character limit, so the local
map is named `Pathfinder Baseline` with slug `pathfinder-ui-baseline`.

- Systems: Jita, Amarr, and Thera.
- Connections: Jita-Amarr and Amarr-Thera.
- Selected system: Jita.
- Node screen origins: Jita `(884,390)`, Amarr `(1139,330)`, Thera `(1139,570)`.
- Info: `(66,58)`, `250x200`; Signatures: `(66,706)`, `250x300`.
- Routes: `(1344,58)`, `510x200`; Local: `(1604,268)`, `250x510`.

Coordinates are CSS pixels at the capture viewport and device scale.

## Capture Contract

Use a 1920x1080 viewport, 100% zoom, and device scale 1. Preserve the systems,
connections, selected system, and widget layout when switching themes. Mask the
top-right character portrait and any character or account identifiers in memory
before writing PNG files; never save an unmasked frame to disk.

## Default Capture Set

`default/` contains the eight Default-theme evidence images:

- `full-layout.png` and `map-canvas.png` capture the complete scene and map.
- `widget-info.png`, `widget-signatures.png`, `widget-local.png`, and
  `widget-routes.png` isolate the four required widgets.
- `map-settings-dialog.png` records the Common tab with Theme set to Default.
- `topbar-rightbar.png` preserves only the application chrome in its original
  viewport positions.

All files were inspected after capture. The portrait area is replaced before
PNG encoding, and no character name or account identifier is visible.

## Pathfinder As-Is Capture Set

`pathfinder-asis/` repeats the same eight filenames, viewport, map data,
selection, and window geometry after changing only Theme to Pathfinder.
Automatic character tracking was disabled before capture so the scene cannot
gain location systems between themes. See [`COVERAGE.md`](COVERAGE.md) for the
surface-by-surface assessment.

Initial quality results and known repository failures are recorded in
[`quality-baseline.md`](quality-baseline.md).
