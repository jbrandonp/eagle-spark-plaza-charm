# Shadows of the Abyss — Design V3 / Direction de production

Status: implementation contract for the revised design. The web prototype is
the experimental implementation; Godot is the production target. This
document supersedes conflicting *design decisions* in SOTA_SPEC_v2.md, but
does not supersede its Godot/GDScript architecture constraints. Numerical
targets are hypotheses to validate, not measured results.

## 1. Product and identity

An oppressive single-player isometric action RPG about descending beneath
Veyre, choosing how much danger to accept and returning with objects that
change how you fight. The promise is not a larger Diablo. It is concentrated
tactical decisions, intelligible danger, memorable discoveries, and a
recognizable funerary mythology.

Player fantasy: a fragile but increasingly resourceful trespasser learns
the rules of the dead, masters a fighting style, and carries evidence of
that mastery back to the surface.

Four pillars:
1. Read before reacting. Every hostile action has a cause, a warning and
   an answer. Death explains a decision rather than hiding behind RNG.
2. Build changes behavior. Rewards modify rotations, ranges, positions,
   resource decisions or synergies, not only damage per second.
3. Risk is chosen, not imposed without warning. The player can prepare,
   retreat, commit or seek optional encounters.
4. The dungeon tells a coherent story through topology, silhouettes,
   encounters and sound, not a series of randomly decorated rectangles.

Anti-pillars: no daily chores, loot-box monetization, mandatory account,
level-scaled gear treadmills, false difficulty from illegible VFX, or
endgame expansion before the first act is genuinely satisfying.

## 2. Loop architecture and pacing

| Scale | Loop | Success signal |
|---|---|---|
| 1–3 s | Read threat → move, attack or dodge → feedback | Intent is obvious and controls obey |
| 15–45 s | Assess room → isolate or group enemies → exploit recovery → collect | Player makes a tactical decision |
| 3–6 min | Select route → optional reward / shrine → guardian → exit or return | At least one meaningful choice |
| 12–25 min first run | Four floors, three guardians, final boss, town breaks | A complete story and a new build |
| Subsequent runs | New seed, new class or skill pair, optional vow | Different strategy, not just different map |

The 8–15 minute target from V2 remains a possible experienced-run pace;
do not force first-time players through the tutorial at that speed.

Town is a decompression space: heal, prepare, compare gear, read the next
curse, buy supplies and descend. No combat and no forced walking solely
to pad time. Gates and exit must be visibly distinct.

## 3. Classes, progression and build diversity

Each class uses the same common controls, two active skill slots and basic
attack. Start with two learned skills so that the identity is visible early.
New traits are active behavior incentives, not passive DPS inflation.

| Class | Trait (implemented in web) | Preferred rhythm | Weakness |
|---|---|---|---|
| Cendrier | Successful basic swing restores 4 stamina once per swing | Commit, sweep packs, recover stamina, protect | Slow approach, cannot chase without planning |
| Liseuse | Successful basic swing restores 6 mana once per swing | Place a zone, kite, spend mana, risky melee to refuel | Resource starvation, fragile in melee |
| Fil-de-nuit | Rear basic attacks gain 20% base damage; successful rear swing restores 5 stamina | Reposition, throw blade, strike rear, disengage | Poor frontal efficiency; positioning required |

Unlocks: initial skills available at level 1; other tree slots unlock at
levels 2, 3, 5 and 7. Passive skills have one effective rank; actives have up
to five. Existing learned skills are retained by legacy saves. Player can
allocate +5 attribute points and +1 skill point per level. Keep level cap 30
for Act I, but aim for a first clear around levels 5–7. XP beyond cap is ignored.

Tree roles and build examples (not promises of verified balance):

- Cendrier / Entaille: Cleave + Execute, pack thinning and finishing.
  Rempart: Iron Cry + defensive skills, counterattack and sustain.
  Cri: Shatter + Banner, timing and control. Avoid permanent stun loops.
- Liseuse / Sceau: Bolt + Name, ranged precision and pierce.
  Ruine: Ember + Frost or Well, positioning and zone control.
  Maléfice: Mark + Erase, primer and payoff. Do not force melee builds
  to depend on physical-only affixes or vice versa.
- Fil-de-nuit / Lame: Cut + Backstab, positional burst.
  Trait: Knife + Fan, ranged bleed and multi-target decisions.
  Alchimie: Smoke + Vial, disengagement and poison. Potion-consuming
  Distillation trades immediate sustain for the next encounter.

Every active ability must answer six questions in data/tooltips:
range, delivery, damage, resource cost, cooldown and tactical function.
Skills with incomplete behavior must be disabled or accurately named.
Do not add a fourth class before three distinct builds per existing class
can finish the first act.

Later gated improvement: free respec during early tutorial, then a clearly
priced town respec; skill preview on training targets. Do not implement
skill-specific upgrade costs until telemetry demonstrates a need.

## 4. Combat contract

Keep fixed-step simulation, deterministic seeds, independent damage
resolver, physical armor and elemental resistance. Avoid balancing via
hidden scaling by player gear score.

| Rule | Design target |
|---|---|
| Basic attack | No cost; impact at 55% of attack cycle; attack direction locks on commit |
| Skill input | Immediate intent acknowledgement; windup where appropriate; 150 ms buffer target |
| Dodge | 0.32 s movement, 0.16 s immunity, 25 stamina; 120 ms buffer / 0.48 s total recovery targets |
| Damage | Armor only mitigates physical hits; damage over time ignores armor |
| Hit feedback | Miss cannot apply status; true no-damage control effects remain legitimate |
| Projectiles | Announced hostile cast, finite flight, walls block, explicit pierce, 32 active maximum |
| Crowd control | Stun cancels pending non-boss attacks; fear cancels windups; boss cannot be stun-locked |
| Hazard exception | Molten death explosion remains after enemy death and keeps its warning |
| Fairness | No boss threats outside its arena, no unseen attacks from unexplored rooms |
| Threat density | At most 8 ordinary enemy windups concurrently in the prototype; 12 total attacking target after playtest |

DoT duration, status icons, cooldowns and damage-type colors must agree with
the actual effect. Player toggles for shake/hitstop and telegraph thickness
must not change hitboxes. The current prototype's thickness option still
changes some radii; decouple it before production acceptance.

Combat balance experiments:
- Isolated starter enemy: TTK 1.2–3.5 s, including ordinary misses.
- Four trash enemies at equal level: stationary player dies in 4–9 s;
  skilled dodging should significantly improve survival.
- Elite: 6–14 s; guardian: 12–30 s; final boss: 45–90 s.
- Test each class at starter gear and at comparable floor rewards.
  Record median and slowest runs, damage taken, potions, and avoidances.
- A build that requires permanent potion consumption merely to attack
  fails the resource test. A build that holds one key through every
  encounter fails the decision test.

These bands are tuning gates, not measured outcomes. Run deterministic
fixtures and human tests before altering enemy HP globally.

## 5. Loot, equipment and economy

Retain readable five-tier rarity and affix family exclusion. Epic items
get the next available affix tier; legendary items are gameplay hooks
and remain unsellable. Legendary affixes must not be a random stat dump.

V3 reward changes implemented in web:
- One guaranteed rare-or-better reward per guardian; ordinary item rolls
  continue separately. A 35% preference for the starting weapon base on
  that milestone roll gives direction without removing off-class gear.
- Legendaries restricted to the final boss and its guaranteed chest.
- Magic Find uses normalized weights w[i] * (1 + MF/150)^(i/2), cap 150.
  This makes higher rarities relatively more likely even on boss tables
  without common drops. The exact curve is provisional.
- Gold collection does not consume an item attached to the same drop.
- Gear that cannot meet attribute requirements grants no stats or unique
  hooks. Active gear can enable other items, but a piece cannot satisfy
  its own requirements.
- Inventory compares actual derived HP, mana, armor and weapon damage;
  inactive equipment is labeled.
- Ash shrine accepts only a magical sacrifice and only if a common
  equipped item can benefit; the output has one affix.

Economy baseline: potion price 20, common/magic/rare/epic resale multiplier
2/6/16/40; no legendary resale. Keep gold relevant for preparation,
not an infinite power lever. Separate carrying loss from protected stash.
Never balance economy on the assumption every drop is sold.

Later: merchant stock with deterministic rotations, class-useful gear,
salvage only if inventory friction warrants it, respec sink, and rare
items with behavior-changing conditional affixes. No crafting or sets
until gear comparison, farming cadence and the unique hooks pass tests.

Reward acceptance:
- Every guardian offers a meaningful loot opportunity.
- Every final-boss kill leaves an accessible legendary reward.
- No dropped item can disappear solely because gold was collected.
- Equipped item effects, tooltip and comparison agree.
- Balance distributions measured over at least 10,000 seeded rolls.

## 6. Expedition risk, exploration and level design

Floor curse is deterministic from the run seed, with no repeats on
floors 2–3, forced Mourning on floor 4. It is announced before confirmation.
The optional Iron Vow increases incoming damage by 20%, enemy gold by
25%, and effective Magic Find by 25 points. These are explicit tradeoffs.
The vow persists on save/restart, resets in town and is selected anew at
the next descent. Do not create a mandatory high-risk meta.

Room grammar: entrance safety → encounter teaching one behavior → variation
→ optional room choice → elite/treasure/shrine → named guardian → exit.
Keep the named guardian mandatory; elite rooms are separate opportunities.
For a first-act slice, prioritize memorable encounters over more rooms.

| Floor | Teaching objective | Encounter recipe | Guardian identity |
|---|---|---|---|
| Narthex | Learn telegraph, move, recover and loot | Small melee pack, then wider pack; one safe optional reward | Gardien du seuil |
| Cryptes | Learn spacing and flanking | Slow frontline plus bats; no unreadable simultaneous swarms | Chœur des cryptes |
| Cendriers | Learn ranged threats and cover | Cultist windup + melee screen + visible trap; corridors offer cover | Acolyte de la cloche |
| Clocher | Combine skills, resources, movement | Mixed encounters with preparation before final arena | Sacristain endeuillé |

Exit near guardian/boss and return gate near entrance. Player can see the
choice before descending. Hidden rooms are bonuses, not mandatory paths.
Map should reveal topology as explored. Save state retains opened chests,
dead enemies and explored tiles.

Procedural acceptance: 50 seeds × four floors; no invalid or isolated
mandatory objective; one guardian or final boss exactly; final arena
at least 11×11 including fallback; no spawn in wall or near start; active
enemy cap 40. Track fallback rate separately (target <5%, not validated).
Run additional 1000-seed stress sweep before widening generation.

## 7. Enemies and boss encounter design

Every ordinary enemy must have a recognizable silhouette, sound cue,
telegraph shape, punish window and counterplay. Do not create difficulty
by merely increasing HP.

- Serf d’os: slow melee arc/circle; teach spacing and recovery.
- Chauve-crypte: flanker; teach repositioning, not unavoidable damage.
- Cultiste: visible directional casting line before projectile; walls and
  sidesteps are valid answers.
- Brute: broad line attack; teach lateral movement, then punish.
- Affix variants: Swift (shorter warning, never zero), Brutal (slower
  commitment, stronger damage), Molten (death warning), Warded (alternative
  damage type / armor reduction). Clearly label affix and effect.

Sacristain: lock arena only after player enters. Phase 1 teaches bell
circles and melee. At 70%, add ground hazards; at 35%, summons and speed.
Keep a safe movement route; bound simultaneous hazards and summoned units.
At death cancel boss-owned warnings, disable arena traps, remove summons,
leave guaranteed legendary chest and unlock exit. No offscreen boss attacks.

Future bosses should reuse telegraph grammar but change the tactical
question (water/position in Act II; vision/identity in Act III).
No new boss until the Sacristain has been defeated by all three classes
on multiple seeds without a dominant exploit.

## 8. UX, onboarding and accessibility

Core HUD priority: threat and player resources, objective, skill cooldown,
then noncritical log. No full-screen panel for every common item. Mobile
must preserve aim and deliberate movement, not auto-fire through menus.

First-run tutorial, diegetic and short:
- Sexton teaches prepare and heal.
- Gate preview teaches mutator and optional vow.
- First enemy teaches ground warning; dodge prompt appears once.
- First guardian teaches reward comparison and next descent.
- Show a cause-of-death line and a useful next action, not blame.

Implemented: class trait descriptions, progression gates, pre-floor
preview and vow, inventory comparison, death/win/pause run summary.
Remaining: teach controls, improved HUD spacing, accessible remapping,
skill buffers, controller support, settings persistence, screen-reader
labels for inventory and skill buttons, high-contrast shapes independent
of damage-type color, optional screen shake. Test keyboard AZERTY/QWERTY
and touch separately. Never let a held key leak through a paused overlay.

## 9. Art direction, music, sound and narrative

Visual identity: wet stone, oxidized bronze, faded funeral fabrics,
ivory bone, cold lunar blue and warm lanterns; each floor gets a distinct
silhouette language and a limited accent palette. The world is decayed
ritual architecture, not generic fantasy caves.

Camera: fixed orthographic angle, clear player/enemy silhouettes,
readable ground. Telegraphed shapes remain visible under all lighting.
VFX hierarchy: lethal warning > interaction > skill impact > decoration.
Use procedural graybox until encounter readability is proven.

Sound: spatial ambience and silence, distant bells, scrape of iron,
distinct cultist cast, weapon impact, and a sparse motif for boss phases.
Avoid permanent music bed at high volume. Use documented licensed local
assets; no generation quotas spent before the vertical-slice gate.

Story: Veyre keeps the names of its dead; the bell makes burial a debt.
The Sexton is a witness, not a quest vending machine. Each floor introduces
one contradiction about the ritual. Show it through props, short barks,
room composition and the boss, not mandatory lore reading.
Act II and III may follow the water and then the missing name, but no
scope commitment until Act I is stable.

See ART_PIPELINE.md and REUSE_AND_LICENSES.md for asset acquisition gates.
No final assets or new audio tracks are included in this design revision.

## 10. Death, persistence and pacing

Death resets the floor on its seed and same curse/vow, with a 10% carried
gold loss. Current web implementation keeps player inventory/level; treat
this as a deliberate prototype rule and test for farming exploits.
A future production choice must specify whether entry-snapshot restoration
reverts resources and loot. Do not silently duplicate rewards via F9.

Local save envelope includes checksum and validation. Dungeon snapshot
stores persistent entities, not in-flight attacks. Loading clears
transient attack state. Checksum detects corruption, not malicious tampering.
No online authentication required.

## 11. Measurement and acceptance

Implemented local RunMetrics: active dungeon seconds, non-summoned kills,
guardian/boss kills, damage received, deaths, retreats, dodges, potions
consumed and collected gold. Summary on pause, death, win. No remote
telemetry, identity collection or analytics account.

Playtest sheet: class / seed / vow / build / floor reached / duration /
deaths / potions / damage received / gold / cause of death / most satisfying
choice / confusing moment / technical failure. Collect separately for
first-time players and repeat players. Minimum acceptance matrix:
3 classes × 5 seeds × safe/vow = 30 complete attempts.
Do not treat deterministic unit-test success as a playtest.

Quality gates in order:
1. CI green: web tests, typecheck, dev build; Godot import and headless tests.
2. Three-class first-act complete playthroughs and save/load acceptance.
3. Tune combat and reward distributions using recorded results.
4. Port the validated systems to Godot, then compare fixed fixtures.
5. Art, animation, lighting, sound pass; profile 60 FPS target at 1080p
   on a documented test machine, not theoretical hardware.
6. Only then add a second act, challenge variants, and more item hooks.

## 12. Explicit deviations from V2

New class traits; two starting skills; progression gates and full tree
experimentation; optional vow; deterministic floor curse independent of
combat RNG; one guardian plus optional elite; guardian rare milestone;
boss-only legendary drops; revised Magic Find weighting; exit by guardian;
separate browser experiment and Godot production track.
These are intentional V3 design changes, not claims that the original
V2 contract was already fulfilled. Any new deviation must be documented
and covered by a test or a recorded playtest result.

## 13. Implementation map

| Area | Source |
|---|---|
| Class traits and unlocks | src/game/design.ts |
| Simulation, encounter logic | src/game/world.ts |
| Gear stats and activation | src/game/stats.ts |
| Loot weights and item rolls | src/game/loot.ts |
| Generator and navigation | src/game/dungeon.ts, path.ts |
| Save validation | src/game/save.ts |
| HUD and interaction | src/components/abyss-game.tsx |
| Run measurements | src/game/metrics.ts |
| Web tests | src/game/*.test.ts |
| Godot foundation | godot/ |

The code is a revised prototype. No claim is made that untested systems,
human game feel, complete Godot port, final artwork or balance are finished.

## 14. V3.1 refinement — player agency

- Input buffering 150 ms for skills and 120 ms for dodge, 480 ms dodge recovery. Accessibility thickness affects rendering only.
- Protected gold transfers in town, free early skill respec (level 4 or below), later 30 gold per level. Respec does not reset attributes.
- Guaranteed boss chest prefers the class's signature unique with 65% probability, otherwise uniform. This yields about 76.7% total signature chance and preserves surprise.
- Final exit warns about uncollected legendary loot; recovery slot preserves the previous valid browser save.
- Death recap identifies the final threat, and mobile exposes both skills and both potion slots. No claim of manual input validation yet.

## 15. Presentation and narrative pass

Prototype art is procedural: distinct palettes, stone joints, hero silhouettes, stronger rarity indicators, attack countdown rings and discovered exit markers. It is not final asset production. Web audio uses original short synthesized cues and a sparse original ambient motif (opt-in), with persisted volume and toggles. Godot retains the local licensed-file audio gate. Twelve original optional lore fragments are placed in generated rooms, with a persistent journal. The final reward can be deliberately left behind after an explicit warning. Manual art/audio and narrative playtests remain required.
