# V3.5 — Evidence gates

These changes are a candidate, not an accepted commercial release. No GPU or human listening claim is made.

## Endgame
The dedicated CI matrix covers three classes × three builds × two seeds (18 independent attempts), each beginning at level one and attempting the campaign and tiers 1–20 in order. Only reaching the requested tier AND winning counts. Per-tier elapsed simulation time, deaths, level, weapon and specialization are recorded. The strict gate fails on a loss, runtime error, empty matrix or incomplete progression. Five deaths per tier remain the bot's limit; no injected items or guaranteed wins. Use the resulting failures to tune builds rather than lowering difficulty blindly. Human balance remains separate.

## Cross-platform contract
Both engines consume the same 18 numerical fixtures for hit chance, critical chance and direct damage mitigation. Existing native skill tests remain separate. This does not resolve RNG streams, status ticks, movement, UI, save formats, or native-only features. Native expansion and crafting remain intentional additions.

## GPU and art/audio acceptance
Run the exported candidate on physical hardware with 1080p and 720p, both Forward+ and Compatibility where supported. Record adapter, driver, renderer, physical display size, FPS cap, VSync, p95/p99, actions, maximum enemy/projectile/warning counts, memory and screenshots. Reject empty workloads. Use 60 FPS / p95 <= 16.7 ms as a proposed target; 30 FPS / p95 <= 33.3 ms fallback. CI software rendering is not physical validation. Test normal play and high-tier crowds separately; the existing automated benchmark starts at seed 12, Act I.

Art review: silhouette recognition for all classes/enemies, animation poses, texture legibility, warning contrast, UI overlaps at both resolutions, and readability when effects overlap. Audio review: nine themes, loop seams, positional warnings, ducking, mute, headphones and speakers, perceived loudness and fatigue. Numerical mastering is not listening. Existing original procedural models remain the baseline; no unlicensed asset import or unverified professional-quality claim.
