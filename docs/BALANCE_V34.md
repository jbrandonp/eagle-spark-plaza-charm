# V3.4 balancing pass

V3.3 final 51aa8da: 30/30 Act I, 9/9 build, 4/6 extended. Both Ashen extended runs failed on the Regent. V3.4 introduces a dedicated two-second recovery after the Regent special, cancels overlapping warnings when it begins, prevents new ordinary attacks during recovery, lowers the base health/damage moderately and slows summons. Restores web STR/INT direct hit scaling and energy-based mana regeneration. Endgame tiers now record highest completion and award essence once per tier. Tests traverse every tier's generation, scaling, reward and cap, plus action-only tier 1 campaign runs. Structural tests are not proof that all twenty tiers are balanced for human play.

Second pass: radius-aware navigation rather than point-ray path shortcutting, wall-aware bot telegraphs and safe sidestep paths; Sacristain gains a readable 0.75s warning and recovery before further specials. Added seed 99 navigation fixture and failure diagnostics. No guaranteed victories are inferred.
