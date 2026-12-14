# Art and audio production gate

Do not generate final artwork until the Godot slice passes functional tests and
human playtests (all three classes, boss, loot, save/load, performance).

## Order of work
1. Establish graybox silhouettes, camera visibility and attack telegraphs.
2. Select a documented CC0 environment kit. Record source, version, license and
   attribution in an asset manifest. Reuse the kit rather than generating each wall.
3. Build one environment set: floor, wall, arch, stair, door, chest, shrine.
   Verify scale, collision, material count and draw calls before expanding.
4. Create heroes and enemies as a small controlled batch. Require consistent
   scale, pivots, silhouettes, animation readiness and in-game readability.
5. Add lighting, fog, hit VFX, ambient particles and accessible contrast.
6. Replace synthesized placeholder audio with licensed local SFX and ambience.
7. Test on a target machine. Record frame time, memory, draw calls, enemy and
   projectile budgets; reject changes that regress readability or performance.

No external asset has been downloaded or added in this phase. This is a gate
and production checklist, not proof of completed art.
