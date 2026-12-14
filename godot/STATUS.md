# Status

- Session 0: primitive scene, camera-relative movement, input actions and
  autoload scaffolds authored. Godot 4.4.1 headless import and startup passed
  in GitHub Actions run 49186207291. Visual and manual input acceptance pending.
- Session 1: pure combat, critical hit and XP formulas + fixtures authored.
  The headless fixture runner passed in that same run; combat laboratory authored with an announced melee strike, dodge and basic damage through the pure resolver. Runtime and fixtures passed in GitHub Actions run 49187606704; this is a one-enemy laboratory, not the complete combat port.
- Sessions 2–6: not ported. Reuse tested algorithms and data from src/game.
- Session A: not started; art stays behind the gameplay gate.

See ../docs/GAME_DESIGN_V3.md for the revised design target. It is not a claim
that the full V3 web mechanics are implemented in Godot.

## Native exploration laboratory

Session 2 groundwork: deterministic 48×48 generator with distinct floor configuration, a mandatory objective at the end of a spine, optional branches and native A*. A separate graybox exploration scene is accessible via G in town. It exposes all four floor layouts; enemies are spawn metadata only. Tests cover 200 generated plans, deterministic replay, spawn validity and path to the boss. The exploration laboratory is not yet linked to the combat laboratory or a native campaign. This geometry is intentionally not byte-identical to the web generator; port parity remains open.

Native 200-plan fixtures, headless import and exploration scene boot passed in run 49188270841. No visual or input playtest is implied.

## Native integrated expedition prototype

N in town opens a separate first integrated native run. It connects the generator, movement, click targeting, all three starter skill pairs, resource costs, announced attacks, projectiles, XP, gold, simplified equipment drops, guardian-locked floor progression, boss phase hazards, retry and win. Scene pools are allocated up front. It is not complete web parity: no native full affix/inventory system, skill trees, persistent saves, shrines, mutators, final unique hooks, full art, sound or narrative. The newly authored tests cover class startup, guardian gate, reward and descent, dodge and death retry; runtime verification pending.

Native save snapshot, checksum/backup slot, native lore markers, pooled local audio, HUD health labels and stone boundary meshes authored. These are development-quality assets; no final visual or listening acceptance. A separate native save is used, not cross-compatible with the browser. New fixtures are pending validation.
