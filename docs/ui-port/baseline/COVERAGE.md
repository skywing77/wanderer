# Pathfinder Theme Coverage

This assessment compares the same 1920x1080 scene in
[`default/`](default/full-layout.png) and
[`pathfinder-asis/`](pathfinder-asis/full-layout.png). Systems, connections,
selection, zoom, and widget geometry are unchanged; only Theme differs.

| Surface | Verdict | Evidence | Assessment |
| --- | --- | --- | --- |
| Map background | Applied | [Default](default/map-canvas.png) / [Pathfinder](pathfinder-asis/map-canvas.png) | Pathfinder replaces the fine dotted field with the large square grid. |
| Solar-system nodes | Applied | [Pathfinder map](pathfinder-asis/map-canvas.png) | The Pathfinder node renderer and selected-node treatment are active for Jita, Amarr, and Thera. |
| Connections | Applied | [Pathfinder map](pathfinder-asis/map-canvas.png) | Both curved Jita-Amarr and vertical Amarr-Thera edges render on the Pathfinder canvas. |
| Info and Signatures | Partial | [Info](pathfinder-asis/widget-info.png) / [Signatures](pathfinder-asis/widget-signatures.png) | Content remains usable, but window chrome retains the Default neutral panel language. |
| Local and Routes | Partial | [Local](pathfinder-asis/widget-local.png) / [Routes](pathfinder-asis/widget-routes.png) | Canvas transparency changes the backdrop; headers, controls, and empty states are otherwise unchanged. |
| Map settings dialog | Not applied | [Default](default/map-settings-dialog.png) / [Pathfinder](pathfinder-asis/map-settings-dialog.png) | The Theme value changes, but the dialog shell, tabs, spacing, and controls do not. |
| Topbar and RightBar | Not applied | [Default](default/topbar-rightbar.png) / [Pathfinder](pathfinder-asis/topbar-rightbar.png) | Navigation chrome and icons remain visually identical outside the map surface. |

The current implementation therefore establishes a map-surface baseline, not
a complete Pathfinder application skin. Widgets and surrounding application
chrome remain the primary visual-port scope for later phases.
