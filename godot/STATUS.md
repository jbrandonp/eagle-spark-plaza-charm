# V3.3 production status

## Completed increments
- Mechanical corrections, crafting/recycling/enchanting/promotion, nine class specializations, persistence and save fallback.
- Optional Acts II–III: eight floors total, five new enemy definitions and two new bosses, narrative extension and twenty challenge tiers.
- Internal content workbench for existing skill/item/affix/unique rows, native encounters, quests, lore and specializations; shared catalog draft apply tool.
- Original procedural skinned 3D models with material-surface batching, 5-bone humanoid/3-bone bat rigs, four weight slots, pose blending, stone albedo/normal/roughness maps, impact VFX. These are development-quality assets, not final authored art.
- Nine original 24-second music tracks, 11 cues, RMS/peak normalization, compression/limiter/ducking/crossfades and independent mix sliders; no professional listening acceptance.
- Native main menu, benchmark and Windows/Linux unsigned export pipeline.
- Targeted behavior coverage for all native skills, affixes, four shrines and three unique hooks; cross-client catalog synchronization. Exact gameplay parity still not proved for every interaction.

## Measured evidence before final targeted parity revision
- Run 49241411393: 30/30 Act I, 9/9 alternate build attempts, 6/6 eight-floor attempts after balancing; all three jobs green.
- Run 49242057544: same 45/45, full headless tests and rendered software captures; software benchmark (llvmpipe, Linux, virtual EPYC): 995 frames / 30 seconds, 33.13 FPS mean, 34.77 ms p95, 38.56 ms p99, 125 maximum draw calls, 47.8 MB Godot reported static memory. Not a real GPU benchmark.
- Run 49242057489: Windows and Linux unsigned exports, actual expedition smoke both passed. Artifact 16730341281 is a verified candidate at 3ad6d49, not the latest source.
- Latest targeted parity revision requires a fresh run; do not mark it green until confirmed.

## Still open
Human playtests, physical GPU/controller/audio validation, authored high-detail professional art/animation and music listening/mastering review, deeper balance of specialization/endgame progression across seeds, editor UX/roundtrip acceptance, exhaustive web/native mechanical parity and final commercial release. Store publishing requires the owner's distribution account and legal/product approvals. No main merge or commercial publication is implied.
