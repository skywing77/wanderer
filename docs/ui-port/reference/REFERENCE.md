# Pathfinder v2.2.4 References

These images come from the read-only Pathfinder source at
`C:/Users/user/AppData/Local/Temp/claude/pf-orig`. The source worktree was clean,
`HEAD` resolved exactly to tag `v2.2.4`, and the verified commit was
`536cd425bf349a3432af575c7f2a454c88c4467c`. No source files were modified.

| Local reference | Original path | Design evidence |
| --- | --- | --- |
| [`map-connection-mass-menu.jpg`](map-connection-mass-menu.jpg) | `img/gallery/map_2.jpg` | Dense map overview, colored nodes and edges, connection context menu, EOL toggle, mass preservation, and fresh/reduced/critical stages. |
| [`map-system-status-menu.jpg`](map-system-status-menu.jpg) | `img/gallery/map_3.jpg` | Grid canvas, system context menu, lock/rally actions, and the color-coded unknown/friendly/occupied/hostile/empty/unscanned status menu. |
| [`signatures-destination-menu.jpg`](signatures-destination-menu.jpg) | `img/gallery/signatures_1.jpg` | Compact signature table, destination selector, wormhole class labels, update age, search, pagination, and created/updated activity. |
| [`connection-mass-tracking.jpg`](connection-mass-tracking.jpg) | `img/gallery/connection_1.jpg` | Connection cards with total, logged, ship, and remaining mass plus per-character jump logs and mass totals. |

Use these files as visual intent, not pixel-perfect implementation targets.
Later phases should preserve Wanderer's interaction contracts while matching
the information hierarchy, state visibility, and compact density shown here.

## Real-gameplay references (higher fidelity)

Beyond the v2.2.4 gallery stills above, the user supplied screenshots of a
**live, in-use Pathfinder instance** — denser and more feature-complete than the
official gallery, and the true target for this port. Those images contain
personal data, so they live in [`local/`](local/) (git-ignored, local machine
only). Their observed UI details — node rendering, modules, top-bar autopilot
breadcrumb, and a candidate discrepancy table vs. our current build — are
cataloged in text at [`REAL-UI-OBSERVATIONS.md`](REAL-UI-OBSERVATIONS.md) so they
remain usable where the images are absent.
