# V3.6 first stabilization pass

Baseline: 16/18 strict endgame attempts succeeded at tier 20. Seed 12 Nightwire builds 0 and 1 died at tier 20 against grave brutes with stamina below 6. This is a symptom, not proof of a class balance defect. The new action-only bot reserves the cost of one dodge at tiers 15–20, abstains from casting during evasion, and records minimum stamina and time below the dodge threshold. No player or enemy combat stat changed. Compare results before deciding on a balance patch.

Save decoding now rejects malformed envelopes, invalid class and seed; restore rejects fractional potions, malformed drops, and invalid modern inventory items. Enchanting uses the same item level bands as item generation. Regression fixtures added. Legacy save compatibility requires testing before release.

No physical hardware, human acceptance or publishing claim.
