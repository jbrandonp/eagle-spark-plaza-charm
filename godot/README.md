# Shadows of the Abyss — Godot production track

Independent Godot 4.4+ project implementing the beginning of sessions 0 and 1
from ../SOTA_SPEC_v2.md. The existing browser prototype remains supported.

Open this directory in Godot and run the main scene (F5). The town is a primitive
movement/camera test, not a finished level. Combat formulas and XP have headless
tests, but there is no enemy combat scene yet.

```sh
godot --headless --path godot --script res://tests/run.gd
```

Status: source authored, Godot execution not verified in the editing environment.
Forward Plus is required by the production spec. The autoloads are scaffolds.
No generated meshes, plugins or external assets are required. Next gate: verify
the actual editor import and headless tests, then add a single enemy with a
telegraph and damage through the pure resolver.

## Laboratories

From the town, F opens the one-enemy combat laboratory; G opens native dungeon exploration. The exploration laboratory uses deterministic 48×48 grids, distinct floor parameters and click-to-move A*. F near the red objective marker changes floor; Escape returns to town. These are separate development scenes, not the finished native campaign. See STATUS.md for acceptance evidence.

Press N in town for the integrated expedition prototype. Select class with 1/2/3 first. F advances after the guardian dies (or retries after death); F5/F9 save/load native slot; Escape saves and returns to town. The first two skills and simplified relic upgrades are available. Music is optional via the HUD. Native save state and web save state are distinct. See STATUS.md for parity gaps.
