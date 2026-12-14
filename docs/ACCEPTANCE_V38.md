# V3.8 acceptance evidence (14 December 2026)

Source revision dec7bb49192a9444eb646f96d83a058a6e93f5a5:
- Engineering validation https://github.com/jbrandonp/eagle-spark-plaza-charm/actions/runs/49272214001 : all three jobs succeeded. Canvas 46/46 tests, application suites 197/197 and 59/59. Godot parity, replay, campaign, extension, visual and benchmark gates passed.
- Endgame https://github.com/jbrandonp/eagle-spark-plaza-charm/actions/runs/49272213794 : 24/24 action-only paths reached tier 20 (4 classes x 3 paths x seeds 12 and 99). Former difficult Nightwire seed 12 melee and throwing paths finished with 4 and 3 deaths respectively; high stamina pressure remains a design review subject. This does not establish human balance.
- Isolated build https://github.com/jbrandonp/eagle-spark-plaza-charm/actions/runs/49272213851 : 0 npm advisories in the isolated 130-entry build closure at that run; root app still separate. HTML 386686 bytes.
- Software benchmark: llvmpipe 1280x720, 12.64 mean FPS and 99.46 ms p95, 141 peak draw calls, 53.57 MB static engine memory. This is not a GPU benchmark and cannot establish PC/mobile frame rate.

Next revision adds display-only distant actor culling and low-frequency distant animation in economy mode, label update deduplication, pause visual freeze, a second same-resolution economy benchmark, and resource pack hash verification. No measured improvement is claimed until CI reports. Real Meta Muse, physical touchscreen/GPU and audio listening remain external acceptance gates.
