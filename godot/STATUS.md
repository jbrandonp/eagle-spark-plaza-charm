# Native V3.2 status

Current native campaign includes the 36 imported skills and nine equipment slots, all 17 affix definitions, three unique behavior hooks, four shrine interactions, deterministic mutator selection, treasure, merchant, protected gold, attribute points, talents, map, journal and saved progression. Port fidelity is a separate acceptance gate (individual behavior, timing, tags, geometry and damage semantics can differ).

Original low-poly character and monster kit with rigid articulation, textured stone kit, warning geometry and procedural score (five motifs / eleven cues) are integrated. These are development assets, not final authored art, skeletal animation or mastered music. No third-party module was imported from Engine All-in-One.

Automated tests: source catalog synchronization, native fixtures, item validation, rarity sampling, full action-only bot matrix, software-rendered screenshot smoke and existing web/browser tests. The initial six attempts (seed 12, all three classes, safe/vow) achieved four-floor wins. The full matrix and graphics smoke are tracked separately. CPU simulation tick duration is not a GPU benchmark.

Native controller action mappings and right-stick aim added; physical controller acceptance and menu navigation are not validated. Export presets and a manually dispatched unsigned Windows/Linux export workflow are provided; no executable release is claimed before that workflow succeeds and a real install is tested.

Next: review full matrix; fix identified class and build gaps; verify individual effect parity, malformed saves and migrations; production art and human listening/visual review; human playtests; performance on target hardware; export/release acceptance. Larger features remain planned after Act I.
