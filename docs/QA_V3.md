# QA V3.1 acceptance plan

## Automated gates
- npm test, standalone simulation tests, TypeScript, Vite build.
- 1000 procedural plans with actual deterministic mutators; measure fallback rates, verify topology and guardian/boss counts.
- 20,000 boss rarity rolls plus 10,000 guardian rolls; 2,000 affix family checks.
- All classes x four floors smoke simulation and checksum round-trip; no claim of complete victory runs.
- Playwright desktop 1280x800 and mobile 390x844: class choice, new game, desktop movement, F5/F9 corrupt-save recovery, inventory, pause/audio settings, no uncaught browser errors, screenshots.
- Godot headless import, pure fixtures, town startup and combat lab startup.

## Human acceptance still required
30 attempts across 3 classes, 5 seeds, safe/vow. Record win rate, time, deaths, potion economy, boss duration, most confusing attack, build choices, touch comfort. Compare 60 FPS on target machine. Listen to sound mix and review screenshots for contrast and layout. Review French text and narrative pacing. Check actual controller support before claiming it.

No commercial release, finished 3D campaign, professional assets, orchestral score or user-tested balance claimed. The repository branch remains the integration target until the user accepts incomplete production gates or they pass.

## Measured baseline — run 49188136528

- 38 game tests, 197 script tests, 59 additional tests passed (294 unique test executions in npm test).
- 1 fallback among 1,000 web plans (0.1%; floor 3); all topology and spawn assertions passed.
- 10,000 seeded boss rolls per condition: 5.30% legendary at MF 0, 9.79% at MF 150. Guardian rolls had no legendary.
- Build, typecheck and Godot headless passed. First browser test failed waiting for the game to mount after title clicks; the hydration readiness gate and improved diagnostics are in the next revision.
- Native Godot exploration tests and scene boot passed in run 49188270841 (200 native plans); this is not full playthrough validation.

Browser hydration gate fixed: run 49188358185 passed all jobs, including desktop/mobile Playwright. Native integrated expedition run 49188740467 passed the Godot job (headless startup and pure fixtures); later native presentation and persistence changes require revalidation.
