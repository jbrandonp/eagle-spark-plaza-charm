# V3.3 mechanic fidelity ledger

Shared catalog remains the source for 36 skills, 17 bases, 17 affixes, three uniques. New native crafting and specializations are intentional extensions, not silently backported to web.

Corrected native semantics: rank cooldown reduction (4%/rank), separate flat damage scaling (15%/rank), buff durations, status durations and rank DPS, maximum slow, status refresh, isolated three-hit roll, pull toward zone center, preflight capacity checks, weapon damage range, current-HP blood sacrifice, physical blood buff, original ash item level, Blood Moon MF, Tithe HP/gold. Combat RNG streams, damage rounding, exact projectile spread, per-tick status semantics, enemy resistance/AI geometry, potion belt, native XP/attribute progression, and loot draw ordering are not proven byte-equivalent. Native rules may deliberately differ; these require behavior fixtures and human design review.

Forge (at entry): salvage common/magic/rare/epic for 1/3/7/12 essence; promote common or magic for 65 gold and 12 essence, retaining base; enchant one affix for 25 gold and 5 essence, retaining other families; legendary items protected. Nine mutually exclusive advanced paths at level 7, 3 invested ranks in corresponding tree and 80 gold. Respec clears path. Save retains crafting currency and specialization.

Do not infer full production acceptance from source coverage or the existing 30/30 bot baseline.
