# Engineering stabilization

The web prototype and the Godot production specification are distinct targets.
Keep the existing browser build usable. Do not copy the Grok platform scaffold
into a Godot project or assume proprietary tools are portable.

## Baseline gates
- Run npm ci, npm run typecheck, npm run test:game, npm test and npm run build:dev.
- Run a browser playthrough of all three classes, including touch controls.
- Verify 50 seeds x four floors and record fallback frequency.
- Save/load now snapshots enemies, statuses, chests, drops, traps and exploration.
  In-flight attacks and transient player animation are intentionally reset; verify boss and death behavior in playtests.
- Keep the spec's legendary items unsellable and its Magic Find rarity weights.
  These were intentional, not bugs; balancing changes require a spec revision.

## Next steps
1. Verify checksum, runtime validation, periodic saves and corruption handling; add entry-snapshot death semantics and remaining save triggers.
2. Extract world subsystems incrementally behind compatibility tests:
   persistence, progression, inventory, combat, AI, movement and events.
3. Add deterministic replay fixtures, loot distribution tests, boss transitions,
   performance profiling and end-to-end browser tests.
4. Inventory .grok skills, check per-file licenses and adapt portable principles;
   do not transfer unlicensed platform instructions to other repositories.
5. Establish a separate Godot 4.4+ GDScript project with headless combat and
   dungeon parity fixtures. Port validated formulas and data first.
6. Only after the vertical slice passes, adopt licensed art kits, animation,
   lighting, effects and audio; profile and playtest each replacement.

No production deployment or main-branch merge is implied by these changes.

## Current QA scope

See QA_V3.md for automated and manual acceptance, GAME_DESIGN_V3.md for design changes. The Godot combat laboratory has passed headless validation; production dungeons, player skill trees, inventory and persistence still need a native implementation. Browser V3.1 has new mechanics, presentation, audio and narrative, but requires full human runs and visual/audio review.
