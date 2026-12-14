# Production roadmap and acceptance gates

## Scope and order
Godot is the production track; browser is a maintained reference. Act I (four floors, three classes) is the immediate vertical slice. Features proposed for later (crafting/sets, hardcore, factions, multiple acts, endgame, Steam) are not release gates for the slice. Do not mark the game complete merely because CI is green.

## Evidence map
- Content: `node scripts/native-content.mjs --check` compares the generated catalog to web source and validates cross-references. `--export` regenerates it. Edit web source for shared skills/base items/affixes/uniques; edit Godot JSON for native-specific campaign/encounters/story.
- Simulation: `godot --headless --path godot --script res://tests/run.gd`.
- Loot: `godot --headless --path godot --script res://tools/balance_report.gd` samples 120,000 rarity rolls and validates 12,000 items. Expected distributions retained in JSON.
- Bots: `godot --headless --path godot --script res://tests/playthrough.gd` runs six attempts. Add `-- --full` for 30 attempts. The bot uses simulation inputs (no kill/teleport commands), reports losses, not a human skill estimate.
- Render smoke: `godot --rendering-method gl_compatibility --path godot --script res://tests/visual.gd` (real display or Xvfb). Images are evidence of rendering, not artistic approval.
- Original assets: `godot/ART_SOURCE.md`, `godot/audio/SOURCE.md`. Engine All-in-One repository metadata/tree inspected; no clearly identified Godot-compatible reusable module or repository-wide license was established. No files imported. Existing web algorithms, Godot primitives, Godot built-in audio and rendering reused.

## Vertical-slice release gates
1. All tests pass; no script/runtime errors; review screenshots and capture GPU frame-time p95, memory, CPU on documented hardware.
2. All three classes achieve full campaign victory with legitimate actions on multiple seeds; review both safe/vow, alternate builds, time, deaths and potion/loot economy. Bots are a first diagnostic, not acceptance. Human matrix: 30 attempts.
3. Full parity audit per skill/status/affix/unique, shrine semantics, map visibility and economy; stress loading malformed saves and migrations. Native geometry/RNG are intentionally distinct except the deterministic mutator selection. Fix class/build dominance with evidence.
4. Production assets and final animation rigs/skinning, full PBR maps, final lighting/VFX, environmental detail, authored sound and music mix. Current generated work is a coherent development kit, not final authored quality.
5. Native UI UX acceptance with controller, AZERTY/QWERTY, accessibility, resolution scaling, audio/graphics settings; test localization and narrative clarity.
6. Windows/Linux signed or documented unsigned exports, fresh installs, save migration, license manifest, crash reporting opt-in, compatibility matrix, release candidate review.

## Human playtest record
Record class, seed, build, vow, device, graphics settings, resolution, floor reached, victory, time, deaths, potion use, perceived readability, confusing or unfair event, best reward, p95 frame time, peak RAM/VRAM, reproduction steps. No personal telemetry by default.

## Content production backlog beyond the slice
Crafting and salvage; additional unique hooks and items; richer merchant stock; encounter packs, secret rooms and challenge events; mastery and specialization; faction and quest arcs; additional acts; optional hardcore; endgame; achievement/bestiary; localization; tools UI beyond validated JSON; packaging and distribution. Every extension needs a rule specification, tests, asset provenance and measurable acceptance.
