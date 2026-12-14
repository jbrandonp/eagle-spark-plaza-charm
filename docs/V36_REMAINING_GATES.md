# V3.6 acceptance and scope ledger

All 22 workstreams remain tracked. Status is code scope, not a percent-complete claim.

| Workstream | V3.6 evidence / remaining |
|---|---|
| 1 technical validation | CI rerun on each change; inspect final head |
| 2 balance | stamina instrumentation and conservative bot policy; strict endgame results and human tuning pending |
| 3 art | procedural ornaments, existing rig atlas; authored detailed production assets pending |
| 4 audio | endpoint and SFX checks; professional listening and composition refinement pending |
| 5 performance | presentation controls, particles budget, high-tier synthetic benchmark; real GPU profile pending |
| 6 parity | shared fixtures, native deterministic replay; exhaustive cross-engine behaviors pending |
| 7 UX | settings, journal bestiary/achievements; controller/remapping, tutorial and accessibility review pending |
| 8 architecture | presentation module, validation and replay; further simulation decomposition pending |
| 9 tools | content editor and native domain validator; graphical editors pending |
| 10 content | six local achievements, bestiary; new acts/classes, sets, hardcore, factions, seasons etc pending |
| 11 QA | replay and 1,000 layouts; manual and long sessions pending |
| 12 release | unsigned CI candidates; license/price/store approval and release pending |
| 13 engine | Godot resource cache, pooled VFX and batch rendering reused; profile before streaming, LOD and threads |
| 14 game feel | optional camera feedback; perceptual/latency/animation testing pending |
| 15 AI | existing enemy logic retained; coordination, utility and boss variations pending |
| 16 procedural | topology and layout statistics; additional generation grammar/events pending |
| 17 narrative | draft world bible; authored branching quests/dialogue/cinematics pending |
| 18 RPG | existing traits, specializations, forge; additional synergistic item systems pending |
| 19 integrity | stricter save validation and inventory manifest; fuzzing, formal SBOM, reproducibility/signing pending |
| 20 studio | initial production pipeline contract, no private repository transfer; reusable framework extraction pending |
| 21 platforms | local achievements only, no Steamworks SDK or live service integration |
| 22 operations | bug issue template; actual support, patch cadence and consented telemetry pending |

## Performance runs

On an exported executable:
```
shadows-of-the-abyss.exe --resolution 1920x1080 -- --benchmark --benchmark-quality=0
shadows-of-the-abyss.exe --resolution 1920x1080 -- --benchmark --benchmark-quality=2 --benchmark-tier=20
```
Quality 0/1/2 chooses MSAA off/2x/4x and particle cap 32/64/96. Tier option injects only campaign location and enemy scaling for a synthetic rendering workload, not a legitimate character or balance playtest. Benchmark results must record actual hardware; do not compare differing settings as equal. No normal save should be touched.
