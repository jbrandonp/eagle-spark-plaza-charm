# SHADOWS OF THE ABYSS — Spec v2.0

**Titre de travail :** Shadows of the Abyss  
**Nom de code / dossier :** `shadows-of-the-abyss`  
**Version de spec :** 2.0.0 — 2026-12-14  
**Destinataire :** un humain (Brandon) + Muse Code (agent terminal Meta)  
**Moteur verrouillé :** Godot **4.4+**, **GDScript uniquement**, rendu **3D isométrique orthographique**  
**Statut :** contrat d’implémentation. Si un choix n’est pas dans ce fichier, l’agent prend l’option la plus simple déjà compatible avec les décisions verrouillées. Il ne pose pas une série de questions. Il écrit l’écart dans `DEVIATIONS.md`.

Ce document remplace le GDD v1. Il n’est pas un pitch. C’est un contrat : décisions fermées, chiffres, schémas, invariants testables, budget d’assets réel, et prompts de sessions.

Langue du **jeu** : français (un seul fichier `data/locale/fr.json`).  
Langue du **code, des JSON, de `AGENTS.md`** : anglais.  
Raison : Muse Code suit plus fiablement des contraintes en anglais. Le joueur, lui, lit du français.

---

## 0. Comment utiliser ce document avec Muse

1. Créer un dépôt git vide `shadows-of-the-abyss`.
2. Y poser ce fichier sous `docs/SPEC.md`.
3. Copier la section 22 telle quelle dans `AGENTS.md` à la racine.
4. Copier la section 23 dans `.muse/agents.json` si la version de Muse Code du poste supporte `--agents`. Sinon, ignorer ce fichier : ce n’est pas bloquant.
5. Lancer `muse` **dans ce dépôt**.
6. Coller **une seule** session à la fois, dans l’ordre de la section 24.
7. Poser un `/goal` égal à la phrase « Done when » de la session.
8. Ne pas lancer la session suivante si les tests de la session courante ne passent pas.
9. Ne pas demander d’assets 3D Muse avant la session A (après le vertical slice jouable en capsules).

Muse Code est un agent de code longue durée, avec sous-agents parallèles en worktrees git, un journal rejouable, et une génération 3D intégrée. Il n’est pas un studio. Il n’anime pas un personnage. Il ne produit pas un tileset. Il ne « sent » pas le game feel tout seul. Donc : **la simulation se teste sans fenêtre, le feel est décrit par des chiffres, l’art n’est pas sur le chemin critique.**

Contrainte officielle de génération 3D Muse (doc Meta, 2026) :

- **Un objet statique, non riggé, par appel.** Pas d’animation, pas de squelette, pas de scène assemblée.
- Sortie par défaut : **GLB**, dossier `generated_models/<nom>/`. Échelle normalisée, à recaler dans Godot.
- Qualité : `Nano` pour itérer, `Pro` seulement pour les héros finaux, et seulement si le plan d’abonnement l’inclut.
- Chaque modèle compte dans le quota d’abonnement (ordre de grandeur publié : ~30 modèles / 5 h sur l’offre Everyday). Un donjon généré mesh par mesh est une erreur de budget, pas une ambition.

---

## 1. Diagnostic de la v1 (pourquoi elle ferait échouer Muse)

| Problème v1 | Conséquence agent | Correction v2 |
|---|---|---|
| Pitch « supérieur à Diablo 1 » sans critère de fini | L’agent ajoute des systèmes au lieu de fermer une boucle | Vertical slice avec tests et checklist |
| « 3 ou 4 classes, éventuellement un hybride » | Quatre demi-classes, aucune finie | 3 classes, IDs fixes, 2 skills branchés au slice |
| ScriptableObjects cités dans un projet Godot | Vocabulaire Unity, Resources mal fichues | JSON versionnés + un loader. Pas de `.tres` édités à la main au slice |
| « Générer les assets 3D via Muse » comme pipeline principal | Quota explosé, meshes non riggés inutilisables comme persos animés | Capsules d’abord. Kit CC0 pour le décor. Muse 3D limité à 12 héros **après** le gate gameplay. Animation procédurale, pas de squelette |
| Phases de plusieurs semaines, sans ordre interne | Scope creep dès la session 1 | Sessions de 1 goal, dossiers owners, interdit de paralléliser `player` |
| Combat « plus fluide » sans formules | Dégâts codés en dur, impossibles à tuner | Un seul `CombatResolver` pur, chiffres dans `data/` |
| BSP nommé mais non spécifié | Donjons non connexes, boss collé au spawn | Algorithme + invariants + fallback linéaire + 50 seeds testées |
| Sauvegarde « JSON ou Resource » | Formats incompatibles entre sessions | Un schéma, version 1, checksum |
| C# « pour la perf » dès le début | Deux langages, builds cassés | GDScript seul jusqu’à preuve de coût mesuré |
| Pas de non-objectifs | Multi, craft, quêtes, 4 actes dans le premier build | Liste d’interdits explicite |
| Pas de séparation sim / scène | Intestable sans jouer | Cœur pur, scène = vue |
| Feel non mesuré | Click-to-move mou, pas de télégraphe | TTK, i-frames, buffers, leash chiffrés |

La v1 a une bonne direction artistique et une bonne liste de fantasmes (loot, seed, difficultés, QoL). Elle n’a pas de **système de combat lisible**, pas de **contenu chiffré**, pas de **contrat d’agent**. La v2 garde l’ambiance Diablo 1 et change la méthode.

Améliorations de **jeu**, pas seulement de process :

- Menace lisible : chaque attaque ennemie a un télégraphe au sol avant de blesser.
- Le loot change un comportement (dégâts, vitesse, résistance, un hook de unique), pas seulement un chiffre de feuille de perso.
- Un mutateur d’étage annoncé **avant** d’entrer. La variété vient de là, pas de cinq biomes fake.
- Sanctuaires à coût, pas des buffs gratuits.
- Mort = recommencer l’étage (même seed), pas un corpse run. La tension reste, la friction de 1996 non.
- WASD caméra-relatif **et** click-to-move. Les deux.
- 3 attaques de base de classes différentes dès le slice, pas un prototype « guerrier seulement » qui ne prouve pas le loot.

---

## 2. Décisions verrouillées

Ces choix sont fermés. `DEVIATIONS.md` seulement si un choix est infaisable après un essai réel, avec l’erreur collée.

| ID | Décision |
|---|---|
| D01 | Godot 4.4 ou plus récent. Forward Plus. Jolt si proposé par l’assistant projet, sinon GodotPhysics3D. Les deux sont acceptés. |
| D02 | GDScript uniquement. Pas de C#, pas de GDExtension, pas de plugin obligatoire. |
| D03 | Monde 3D. Plan de jeu = **XZ**. **Y = haut**. Caméra orthographique. |
| D04 | Gameplay en grille logique (tuile 2 m) + mouvement libre (pas de snap case par case). |
| D05 | Pathfinding = A* maison sur la grille. Pas de NavigationServer tant qu’un test n’a pas prouvé un besoin. |
| D06 | Simulation déterministe dans `scripts/sim/`, sans `Node`, sans `get_tree()`, sans `await`. |
| D07 | RNG = `RandomNumberGenerator` local. Jamais `randf()` / `randi()` global. |
| D08 | Nombres de balance **uniquement** dans `data/`. Le code lit des clés. |
| D09 | 3 classes : `ashen`, `lector`, `nightwire`. Pas de 4e avant la phase 4. |
| D10 | Une classe peut porter toute arme qui passe les requirements. Les skills déclarent des `weapon_tags`. |
| D11 | Slice jouable = Acte 1, étages 1 à 4 + ville, sans craft, sans Nightmare, sans journal de quêtes complexe. |
| D12 | Items identifiés en difficulté Normal. |
| D13 | Mort du joueur : reload de l’étage depuis la seed, perd 10 % de l’or porté (pas celui du coffre). Pas de cadavre. |
| D14 | Escaliers de sortie verrouillés tant que le boss d’étage n’est pas mort. |
| D15 | 40 ennemis actifs max, 32 projectiles actifs max, pooling obligatoire pour les deux. |
| D16 | UI française via `tr(key)`. Pas de framework i18n. |
| D17 | Fenêtre logique 1920×1080, jouable en 1280×720. Stretch mode `canvas_items`, aspect `expand`. |
| D18 | Un autoload `EventBus` seulement, plus `Game` (état de run) et `SaveManager`. Pas d’autres singletons au slice. |
| D19 | Audio = fichiers CC0 locaux. Pas de musique générée. Pas de TTS. |
| D20 | Décor = meshes primitifs + kit CC0 optionnel. Héros 3D Muse seulement en session A, liste fermée section 18. |

---

## 3. Piliers

1. **Lire la salle en une seconde.** Les zones de dégâts sont peintes au sol avant d’exister. La couleur dit le type. Le joueur meurt d’une mauvaise décision, pas d’un pixel off-screen.
2. **Un objet peut changer la main.** Pas seulement +4 armure. Au moins les uniques changent un pattern d’attaque.
3. **L’étage est un lieu, pas un bruit.** Entrée, salles, boucles rares, trésor en impasse, boss au fond. Seed affichée, rejouable, partageable.
4. **La progression se voit toutes les quelques minutes.** Level-up lisible, un skill rank, un objet équipé, l’étage suivant plus sale.

Boucle minute par minute :

entrer dans la salle → lire les télégraphes → esquiver ou échanger → tuer le pack → un drop coloré → décider équiper ou ignorer → porte suivante.

Boucle d’étage :

mutateur annoncé → 6 à 10 salles → un sanctuaire à dilemme → un élite → boss de 45–90 s → coffre → escalier → ville si le joueur veut vider son sac.

Cible de durée : **8 à 15 min** pour les 4 étages en jouant correctement au niveau de départ du slice (perso niveau 1, stuff de base). Ce n’est pas la campagne finale. C’est la preuve que la boucle existe. La campagne longue viendra de mutateurs, de Nightmare/Hell et de seeds, pas de 40 étages uniques écrits à la main.

### Cibles de feel (TUNING, mais interdites à « améliorer » sans les mesurer)

| Mesure | Cible |
|---|---|
| Latence perçue déplacement | vitesse max atteinte en ≤ 80 ms, pas d’accélération molle type 400 ms |
| Buffer d’attaque / skill | 150 ms |
| Buffer d’esquive | 120 ms |
| Esquive | durée 0,32 s, i-frames 0,16 s, coût 25 stamina, recovery totale 0,48 s |
| Hitstop coup lourd (élite, boss, crit) | 40 ms, jamais sur un projectile de trash |
| Pack de 4 trash, joueur immobile, niveau égal | le joueur meurt en **4 à 7 s** |
| Même pack, télégraphes esquivés | perte de vie < 25 % |
| Trash isolé, arme de départ correcte | mort en **1,2 à 2,5 s** |
| Élite | **6 à 10 s** |
| Boss d’étage | **45 à 90 s**, 2 mécaniques lisibles |
| Ennemis à l’écran qui attaquent vraiment | ≤ 12, le reste patiente hors rayon |

Si un test manuel sort de ces bandes, on édite `data/balance.json`. On ne réécrit pas le resolver.

---

## 4. Non-objectifs (interdit tant que le slice n’est pas vert)

- Multijoueur, coop, PvP, leaderboard en ligne.
- Dialogue à embranchements, cinématiques, voix.
- 4e classe, arbre complet branché (les données peuvent exister, le code du slice n’en équipe que 2 skills + l’attaque de base).
- Craft, gemmes, enchantement, sets (le champ `set_id` peut être `null`, aucun bonus de set).
- Nightmare / Hell (les clés de scaling peuvent exister dans le JSON, non branchées).
- Mini-carte cliquable pour se téléporter. La carte est une révélation, pas un fast-travel intra-étage.
- Physique RigidBody pour les acteurs ou les projectiles.
- ECS maison, framework de states générique « pour plus tard », modding API.
- Génération de musique, de spritesheets, de rigs, de cutscenes.
- Souris-look, over-the-shoulder, lock camera. La caméra est fixe en angles, elle **suit** le joueur.
- Dash animation-cancel, combos à la fighting game, perfect parry. L’esquive a des i-frames. Point.
- Localisation anglaise. Plus tard.

---

## 5. Vertical slice — définition de fini

Une run fraîche, sans asset final, **capsules colorées acceptées**, doit permettre :

1. Menu : Nouvelle partie / Charger / Quitter. Choix d’une des 3 classes. Seed affichée, champ éditable, bouton aléatoire.
2. Ville de Veyre : soin gratuit, coffre, entrée du donjon. Pas de combat en ville.
3. Étage 1 à 4 générés depuis la seed. Le joueur voit le mutateur avant confirmation.
4. Déplacement WASD **et** click gauche. Attaque de base. Skill primaire (clic droit). Skill secondaire (touche E). Esquive (Espace).
5. Au moins 3 archétypes ennemis + 1 boss final à l’étage 4. Les étages 1–3 ont un **gardien de palier** (élite nommé, même IA que l’élite, HP × 2,2).
6. Télégraphes au sol visibles avant le hit.
7. Drops : or, potion, équipement avec rareté colorée. Ramassage par proximity + touche F, ou clic.
8. Inventaire 8×5, 9 slots d’équipement, comparaison simple (+/− sur l’arme et l’armure), équipement effectif immédiatement.
9. Level-up : +5 points d’attributs à répartir, la vie/mana/dégâts changent tout de suite.
10. Carte plein écran (M) : tuiles explorées, joueur, escaliers, boss une fois découvert.
11. Mort → écran → recommencer l’étage même seed, or −10 %.
12. Boss étage 4 mort → coffre légendaire garanti dans la table de l’acte → retour ville possible.
13. Sauvegarde auto à l’entrée d’étage, au level-up, à la sortie vers la ville, et manuelle (F5). F9 charge. Quitter et relancer restaure la position.
14. `godot --headless -s res://tests/run.gd` retourne 0.
15. 50 seeds d’affilée passent le validateur de donjon, dont la seed `1` et la seed `26041996`.

Hors slice, même si le JSON existe déjà : craft, skills de rang > 1 au-delà des 2 skills équipés, actes 2–3, Nightmare, sets, désarmement de pièges, mur secret (peut être codé si gratuit une fois les tuiles destructibles existent — sinon reporté).

**Le mur secret est dans le slice** s’il tient en ≤ 40 lignes : tuile `cracked`, 3 coups, devient sol, coffre derrière. Sinon `DEVIATIONS.md` et on le coupe sans état d’âme.

---

## 6. Fantasy, lieux, ton

**Pitch tenu en une phrase.** Tu descends sous le cimetière de Veyre, où les morts gardent encore leur nom, et chaque étage est une seed que quelqu’un d’autre peut refaire.

**Ton.** Sec, biblique sale, pas gothique fleuri. Textes courts. Pas de blague meta. Pas de lore dump. Le Sexton parle comme un type fatigué qui a déjà enterré le joueur en pensée.

**Ville — Cimetière de Veyre.** Scène faite main, ~30×30 m. Grille, deux ifs morts, un puits, la chapelle-coffre, le Sexton, la trappe. Lumière de lune froide, une lanterne chaude sur le Sexton. Aucun monstre.

**Donjon — la Descente.** Quatre étages, même générateur, paramètres différents.

| Étage | id | Salles | Densité | Ennemis | Mutateur imposé | Gardien |
|---|---|---|---|---|---|---|
| 1 Narthex | `narthex` | 6–7 | basse | `bone_thrall` seulement | aucun | `warden_of_the_gate` |
| 2 Cryptes | `crypts` | 7–8 | moyenne | thrall + `crypt_bat` | roll dans la table | `choir_bat` (bat élite) |
| 3 Cendriers | `ashworks` | 8–9 | haute | thrall + `ash_cultist` + `grave_brute` | roll | `bell_acolyte` |
| 4 Clocher | `belfry` | 7 + arène | moyenne | cultist + brute, peu de trash | `mourning` forcé | boss `mournful_sacristan` |

Le joueur ne choisit pas l’étage : il s’enfonce. Retour ville via portail de l’entrée **seulement après** le gardien/boss de l’étage courant, ou via le menu « Abandonner l’étage » qui compte comme une mort (or −10 %, étage reset).

**Mutateurs** (un max, annoncé, icône + une ligne) :

| id | Effet joueur-lisible |
|---|---|
| `blood_moon` | +30 % densité, +20 % magic find de l’étage |
| `silence` | régénération de mana à 0, les potions fonctionnent |
| `narrow` | couloirs de 1 tuile, packs uniquement dans les salles |
| `mourning` | lumières −40 %, télégraphes restent à pleine opacité (la lisibilité ne se négocie pas) |
| `tithe` | les ennemis ont +15 % HP, l’or droppé +40 % |

Table de roll étages 2–3 : poids égaux, **jamais deux fois le même mutateur d’affilée** dans une run. Étage 4 force `mourning`. Étage 1 force aucun.

**Sanctuaires** (0 ou 1 par étage, salle dédiée, usage unique, choix explicite ou ignore) :

| id | Coût | Gain |
|---|---|---|
| `blood` | 20 % vie actuelle | +25 % dégâts 60 s |
| `ash` | détruit un objet magique aléatoire de l’inventaire, ou échoue s’il n’y en a pas | transforme un objet normal aléatoire équipé en magique (1 affixe) |
| `thirst` | 30 mana | remplit la vie |
| `name` | rien, mais pose un malus : −10 % vitesse 45 s | révèle la carte de l’étage et le boss |

Pas de sanctuaire qui soigne gratuitement. Le soin gratuit est en ville. C’est voulu.

**Quête unique.** `break_the_bell` : tuer `mournful_sacristan`. Suivi = nom du boss + étage courant dans le HUD. 6 répliques du Sexton dans `data/barks.json`, tirées au hasard quand on lui parle (touche F). Pas d’arbre.

**Texte d’ambiance.** 12 lignes max dans `data/lore.json`, lues sur des objets cliquables (pierre, cloche fêlée, page). Une fois chacune par run. Deux phrases maximum par entrée.

---

## 7. Contrôles, caméra, coordonnées

### 7.1 Base spatiale

Godot 4, main droite, Y-up.

```
tile_size = 2.0
tile_center(tx, tz) = Vector3((tx + 0.5) * tile_size, 0.0, (tz + 0.5) * tile_size)
```

`tx` croît vers +X, `tz` croît vers +Z.

Caméra :

- projection orthographique
- `rotation_degrees = Vector3(-52, 45, 0)` au démarrage, ensuite **seule la position** change
- `size` initial 16 (monde), zoom autorisé molette entre 12 et 22
- suit le joueur avec un lerp de position, temps d’approche ~0,12 s, pas de lookahead agressif
- la caméra ne tourne jamais avec la souris

**Déplacement WASD, obligatoire, calculé depuis la caméra. Ne pas hardcoder le diagonale.**

```gdscript
var basis := camera.global_transform.basis
var forward := Vector3(-basis.z.x, 0.0, -basis.z.z).normalized()
var right := Vector3(basis.x.x, 0.0, basis.x.z).normalized()
var wish := right * input_x + forward * input_y
if wish.length() > 1.0:
    wish = wish.normalized()
```

`input_y` positif = touche W = vers le **haut de l’écran**.

Click-to-move : rayon souris contre le plan Y=0. Si l’objet touché est un ennemi ou un interactable, la cible est cet acteur, pas le sol. Sinon chemin A* jusqu’à la tuile du point, puis suivi de waypoints en ligne droite tant que le segment ne traverse pas une tuile bloquée. Arrivée à ≤ 0,15 m du point.

Attaque automatique : si une cible hostile est dans le rayon de l’arme pendant un ordre de déplacement, **ne pas** l’attaquer. On n’attaque que sur ordre (clic sur l’ennemi, ou touche d’attaque si un ennemi est sous le curseur). Pas d’auto-attaque Diablo sur tout ce qu’on frôle : ça casse la lecture des télégraphes. Le clic sur un ennemi = courir à portée puis attaquer jusqu’à ordre contraire ou mort de la cible.

### 7.2 Input map (noms exacts)

| Action | Touches |
|---|---|
| `move_forward` | W, Z, Up |
| `move_back` | S, Down |
| `move_left` | A, Q, Left |
| `move_right` | D, Right |
| `dodge` | Space |
| `skill_primary` | clic droit |
| `skill_secondary` | E |
| `basic_attack` | clic gauche sur hostile |
| `interact` | F |
| `potion_1` | 1 |
| `potion_2` | 2 |
| `inventory` | I, Tab |
| `map` | M |
| `character` | C |
| `pause` | Escape |
| `save` | F5 |
| `load` | F9 |

AZERTY : Z est `move_forward`, A est `move_left`, Q n’est pas un skill. Les skills ne sont pas sur la barre AZERTY du déplacement. C’est volontaire (clavier belge/français).

Souris :

- clic gauche sur le sol = se déplacer
- clic gauche sur ennemi = poursuivre et attaque de base
- clic gauche sur item = se déplacer puis ramasser
- clic droit = skill primaire vers le curseur (direction XZ), même en déplacement
- molette = zoom caméra

### 7.3 Layers physiques

| Bit | Nom | Contenu |
|---|---|---|
| 1 | `world` | murs, sol cliquable |
| 2 | `actors` | joueur, ennemis |
| 3 | `projectiles` | hits de projectiles (Area, pas RigidBody) |
| 4 | `pickups` | items, or, sanctuaires |
| 5 | `telegraphs` | zones visuelles, **ne bloquent pas** et **ne portent pas le dégât** |

Le dégât est appliqué par la sim quand le timer du télégraphe arrive à 0, pas par un signal de collision Godot « au feeling ». La collision ne sert qu’à : mouvement vs monde, pick d’acteur, overlap de projectile testé en code à pas fixe.

Pas fixe : logique dans `_physics_process` (60 Hz). Interpolation visuelle dans `_process`.

---

## 8. Architecture

```
res://
  AGENTS.md
  project.godot
  docs/SPEC.md
  data/
    balance.json
    classes.json
    skills.json
    status_effects.json
    items.json
    affixes.json
    uniques.json
    enemies.json
    mutators.json
    shrines.json
    floors.json
    lore.json
    barks.json
    locale/fr.json
  scripts/
    sim/                 # zéro Node
      rng.gd
      combat.gd
      stats.gd
      loot.gd
      dungeon.gd
      path.gd
      xp.gd
      save_codec.gd
    core/
      game.gd            # autoload, état de run
      event_bus.gd
      save_manager.gd
      clock.gd           # wrappers de timers nommés, pas de Timer anonymes dispersés
    view/
      player.gd
      actor.gd
      enemy.gd
      projectile_pool.gd
      telegraph.gd
      dungeon_view.gd
      town.gd
      camera_rig.gd
    ui/
    tests/
      run.gd
      test_combat.gd
      test_dungeon.gd
      test_loot.gd
      test_path.gd
      test_save.gd
  scenes/
    main.tscn
    town.tscn
    floor.tscn
    player.tscn
    ui/*.tscn
  assets/
    kenney/              # optionnel, CC0, peut être absent
    generated_models/    # créé seulement en session A
    audio/
    fonts/
```

Règle de dépendance : `view` → `sim` et `core`. `sim` n’importe jamais `view` ni `core`. `tests` n’importe que `sim`.

### 8.1 État de run (`Game`)

```
Run {
  version: 1,
  seed: int,
  class_id: string,
  difficulty: "normal",
  floor_index: int,          # 0 = ville, 1..4 = descente
  floor_attempt: int,
  mutator_history: string[],
  gold_carried: int,
  gold_stashed: int,
  player: PlayerState,
  stash: Item[],
  quests: { break_the_bell: "open"|"done" },
  lore_seen: string[],
  floor_snapshot: FloorSnapshot | null
}
```

`FloorSnapshot` : seed déjà connue, liste des tuiles révélées, ennemis morts (ids stables), items au sol, sanctuaire utilisé, boss mort, position joueur. Si null, l’étage se régénère proprement depuis la seed (cas de la mort).

Ids stables d’ennemis : `"{floor_index}:{room_id}:{index}"` assignés à la génération, pas à la vue.

### 8.2 EventBus — signaux exhaustifs au slice

Pas d’autres signaux sans les ajouter d’abord à cette liste dans le code **et** dans `DEVIATIONS.md`.

- `damage_applied(event: Dictionary)`
- `actor_died(actor_id: String, killer_id: String, xp: int, gold: int)`
- `item_dropped(instance_id: String, pos: Vector3)`
- `item_picked(instance_id: String)`
- `xp_gained(amount: int, levels_gained: int)`
- `floor_changed(index: int)`
- `player_downed`
- `save_completed(ok: bool)`

Les UI se branchent là. Les systèmes ne se cherchent pas via `get_node`.

### 8.3 PlayerState

```
{
  "level": 1,
  "xp": 0,
  "unspent_attributes": 0,
  "attributes": { "str": 12, "dex": 10, "int": 10, "vit": 12, "nrg": 10 },
  "skill_ranks": { "ashen_cleave": 1 },
  "bar": { "primary": "ashen_cleave", "secondary": "" },
  "equipment": {
    "weapon": null, "offhand": null, "helm": null, "chest": null,
    "gloves": null, "boots": null, "amulet": null, "ring1": null, "ring2": null
  },
  "inventory": [null, ... 40 slots],
  "potions": [potion_id_or_null, potion_id_or_null],
  "hp": 80,
  "mana": 40,
  "stamina": 100
}
```

Les valeurs de départ réelles viennent de `classes.json`, l’exemple ci-dessus n’est que la forme.

Item instance :

```
{
  "instance_id": "uuid",
  "base_id": "axe_crude",
  "rarity": "magic",
  "ilvl": 3,
  "affixes": [{ "id": "flat_phys", "tier": 1, "value": 4 }],
  "unique_id": null,
  "seed": 12031
}
```

Même `seed` d’item = mêmes rolls. Ne pas reroll au load. `save_codec` ne recalcule pas les affixes, il les relit.

---

## 9. Formules

Tout vit dans `scripts/sim/combat.gd`, `xp.gd`, `loot.gd`. Les tests figent des exemples numériques de cette section. Si le code diverge du tableau « Exemples figés », le test échoue, le code est faux. Pas l’inverse.

### 9.1 Attributs dérivés

Base classe + points dépensés = attribut courant. L’équipement ajoute des bonus plats après.

```
max_hp     = class.base_hp + vit * class.hp_per_vit + bonus_hp
max_mana   = class.base_mana + nrg * class.mana_per_nrg + bonus_mana
max_stamina = 100 + bonus_stamina
melee_flat = (str - 10) * 0.25          # peut être négatif si str < 10, plancher 0 au dégât final
spell_flat = (int - 10) * 0.30
attack_rating = class.base_ar + dex * 2 + bonus_ar
armor      = sum(equip armor) + bonus_armor
move_speed = class.move * (1 + bonus_move_pct)   # clamp 2.0 .. 7.5 m/s
```

Régén :

```
hp_regen / s   = 0.4 + vit * 0.02          # faible, les potions existent
mana_regen / s = 1.2 + nrg * 0.08          # 0 si mutateur silence
stamina_regen  = 22 / s                    # pause 0,35 s après une dépense
```

Vie par potion de base : 45. Mana : 30. Cooldown global de potion : 0,45 s (anti-spam), les deux slots le partagent.

### 9.2 Toucher

```
hit = clamp(0.50 + (attack_rating - defense) / (attack_rating + defense + 100.0), 0.05, 0.95)
```

Les sorts à zone (`delivery: zone`) **ne rollent pas** le hit. Ils touchent s’ils sont dans le cercle au moment du tick. Les projectiles rollent le hit à l’impact. L’esquive (i-frames) annule tout, y compris les zones.

Crit :

```
crit_chance = clamp(0.02 + dex * 0.002 + bonus_crit, 0.0, 0.50)
crit_mult   = 1.50 + bonus_crit_mult
```

### 9.3 Dégâts

Types : `physical`, `fire`, `cold`, `lightning`, `poison`, `shadow`.

```
raw = base_roll(min, max) + flat_from_attrs_if_tag + flat_affixes
raw *= skill.weapon_scale          # 0 si le skill n'utilise pas l'arme
raw *= (1 + increased_pct[type] + increased_pct[all])
if crit: raw *= crit_mult
taken_type = raw * (1 - resist_clamped)
taken = taken_type * (100.0 / (100.0 + armor))   # l'armure ne s'applique qu'au physical
```

Règles :

- L’armure ne réduit pas le feu, le froid, la foudre, le poison, l’ombre.
- `resist_clamped = clamp(resist, -0.30, cap)` avec `cap = 0.75` en Normal.
- Résistance négative existe (malus de sanctuaire ou affixe d’élite) et augmente les dégâts.
- Plancher après mitigation : **1** si `raw > 0`, sinon 0. Pas de scratch à 0 qui « touche » sans blesser, sauf hit raté.
- Un hit raté n’applique pas de status.
- Les DoT ne crit pas, ne sont pas mitigés par l’armure, subissent la résistance du type.

Status (tous implémentés au slice, même si peu de skills s’en servent) :

```
{
  "id": "burn",
  "duration": 3.0,
  "tick": 0.5,
  "dps": 4,
  "slow": 0.0,
  "damage_taken": 0.0,
  "max_stacks": 1
}
```

Réappliquer un status refresh la durée. À `max_stacks`, on ne stack pas plus, on refresh. `slow` est une fraction de move speed (0,25 = −25 %). Les slows ne se stackent pas, on garde le plus fort.

`damage_taken` est additif (0,08 = +8 % dégâts subis).

### 9.4 Attaque de base

```
cooldown = 1.0 / clamp(weapon.aps * (1 + ias), 0.4, 3.0)
```

Pendant le cooldown, l’acteur peut bouger (pas de root), mais ne peut pas relancer l’attaque. Le hit est appliqué à **55 %** du cooldown (le « active frame »), pas au frame 0. Si la cible est sortie du rayon + 0,4 m de tolérance à cet instant, le coup rate visuellement (whiff) sans consommer de nouveau cooldown : le cooldown a déjà commencé.

### 9.5 Esquive

- Direction : wish WASD si non nul, sinon direction caméra-forward, sinon dos à la cible verrouillée, sinon −forward caméra.
- Vitesse pendant l’esquive : `move_speed * 2.4`, ignorante de la décélération.
- I-frames de t=0 à t=0,16 s.
- Ne traverse pas les murs. Glisse le long.
- Un projectile overlap pendant i-frames est consommé (détruit) sans dégâts, pour éviter qu’il touche à la fin du roll. Une zone persistante **ne** se consomme pas : elle retouchera au tick suivant si le joueur est encore dedans et plus en i-frames.
- Coût 25 stamina. Si stamina < 25, l’esquive ne part pas (feedback : flash du globe stamina).

### 9.6 XP

```
xp_to_next(level) = floor(40 * pow(level, 1.7))
```

Exemples figés (le test compare ces entiers) :

| level | xp pour le suivant |
|---|---|
| 1 | 40 |
| 2 | 129 |
| 5 | 617 |
| 10 | 2004 |
| 20 | 6513 |
| 30 | 12976 |
| 40 | 21162 |

Monstre : `xp = floor((6 + 4 * monster_level) * rank_mult)` avec `rank_mult` normal 1, élite 3, gardien 6, boss 25.

Level-up : +5 points d’attributs, restaure 100 % vie/mana/stamina, `unspent` s’accumule si le joueur ferme le panneau. Cap de niveau du slice : **30** même si la formule va plus loin. XP au-delà ignorée.

Courbe volontairement courte : le slice doit faire voir 4 à 6 level-up en une descente, pas un niveau 50.

### 9.7 Loot

À la mort d’un monstre, `drop_index` augmente de 1 sur la run (persisté).  

```
drop_rng_seed = hash32(run_seed, floor_index, drop_index, monster_stable_id)
```

`hash32` est spécifié pour éviter que chaque langage invente le sien :

```
# FNV-1a 32-bit sur la chaîne "{run}:{floor}:{drop}:{id}"
offset = 2166136261
prime = 16777619
# puis on seed un RNG avec ce u32
```

Le test fige `hash32("1:1:0:1:0:0")` — l’agent calcule la valeur une fois, l’écrit dans le test, et ne la change plus. Stabilité > joli chiffre.

Nombre de rolls de drop par cadavre :

| rank | rolls |
|---|---|
| trash | 1 |
| elite | 2 |
| guardian | 3 |
| boss | 5 + 1 unique garanti dans la table d’acte |

Chaque roll :

```
p_item = clamp(base_item_chance * (1 + magic_find/100), 0, 0.85)
```

`base_item_chance` : trash 0,08, élite 0,45, gardien 0,8, boss 1.  
Si raté : roll or `gold = monster_level * rng.randi_range(2, 5)` (toujours, même si l’item passe — l’or n’est pas à la place de l’item, c’est séparé, un seul roll d’or par cadavre pas par roll d’item).

Rareté si item (poids) :

| rank monstre | normal | magic | rare | epic | legendary |
|---|---|---|---|---|---|
| trash | 70 | 26 | 4 | 0 | 0 |
| elite | 20 | 55 | 22 | 3 | 0 |
| guardian | 0 | 45 | 45 | 9 | 1 |
| boss (hors unique garanti) | 0 | 20 | 50 | 25 | 5 |

`magic_find` augmente le **poids** de magic+ en multipliant ces poids non-normal par `(1 + mf/150)`, puis on renormalise. MF du slice vient seulement d’un mutateur ou d’un affixe. Cap de MF effectif : 150.

Potion : chance séparée 0,12 par trash, 0,35 élite, non affectée par MF.

Affixes :

- normal : aucun
- magic : 80 % un seul (préfixe ou suffixe, 50/50), 20 % les deux
- rare : 3 ou 4 (50/50), familles uniques
- epic : 4, tiers +1 (clamp au max du pool)
- legendary : pas d’affixe aléatoire, fiche `uniques.json`

Tiers d’affixe selon ilvl : tier 1 si ilvl < 6, tier 2 si < 12, tier 3 sinon. Au slice les étages restent en tier 1–2. Ilvl = `monster_level`.

`monster_level` étage n = `n + 1` (étage 1 → 2, étage 4 → 5). Boss +2.

### 9.8 Exemples figés de combat (tests)

Soit un joueur `attack_rating 70`, cible `defense 10` :  
`hit = 0.5 + (70-10)/(70+10+100) = 0.5 + 60/180 = 0.8333...` → le test utilise `is_equal_approx` à 1e-4, valeur exacte `0.5 + 60.0/180.0`.

Soit `raw physical 100`, armure 20, resist physique 0 :  
`taken = 100 * (100/120) = 83.333...`

Soit `raw fire 100`, armure 500, resist feu 0,50 :  
`taken = 50` (l’armure ignorée).

Soit `raw fire 100`, resist feu −0,20 :  
`taken = 120`.

Coup `raw 0` → taken 0, pas de minimum 1.

---

## 10. Classes et skills

### 10.1 Départ

| | ashen (Cendrier) | lector (Liseuse) | nightwire (Fil-de-nuit) |
|---|---|---|---|
| base_hp | 70 | 46 | 56 |
| hp_per_vit | 4.0 | 2.5 | 3.0 |
| base_mana | 24 | 55 | 36 |
| mana_per_nrg | 1.5 | 3.5 | 2.2 |
| base_ar | 40 | 25 | 35 |
| move m/s | 4.4 | 4.6 | 5.1 |
| str dex int vit nrg | 14, 10, 8, 14, 8 | 8, 10, 16, 9, 14 | 10, 16, 10, 11, 10 |
| arme de départ | `axe_crude` | `staff_ash` | `dagger_wire` |
| primary | `ashen_cleave` | `lector_ember` | `night_knife` |
| secondary vide au départ | le joueur débloque `ashen_shout` / `lector_bolt` / `night_cut` au niveau 2, déjà dans la barre secondaire | | |

Au niveau 2, le jeu place le second skill dans la barre s’il est vide. Pas de menu d’arbre au slice : les rangs au-dessus de 1 existent en data mais ne sont pas dépensables. Un seul rang actif. L’arbre complet est du **contenu data**, pas du code mort à concevoir plus tard sans chiffres.

Couleurs joueur (capsules avant mesh) : ashen `#8c3a2f`, lector `#3a6f8c`, nightwire `#3f6b45`.

### 10.2 Modèle de skill

```
{
  "id": "ashen_cleave",
  "class_id": "ashen",
  "tree": "rend",
  "delivery": "arc",
  "weapon_tags_any": ["axe", "sword", "mace", "dagger", "unarmed"],
  "weapon_scale": 1.35,
  "flat": { "physical": [0, 0] },
  "stamina": 16,
  "mana": 0,
  "cooldown": 0.9,
  "range": 2.2,
  "arc_deg": 110,
  "radius": 0,
  "speed": 0,
  "lifetime": 0,
  "pierce": 0,
  "status": [],
  "telemetry": "melee_arc"
}
```

`delivery` autorisés au slice : `arc`, `projectile`, `zone`, `self_buff`, `dash_strike`.  
Tout autre delivery est ignoré avec un warning, pas un crash.

Résolution :

- `arc` : ennemis dans le secteur orienté vers le curseur, distance ≤ range, angle ≤ arc/2.
- `projectile` : un projectile, vitesse `speed`, rayon 0,25 m, meurt au premier hit sauf `pierce`.
- `zone` : cercle au point curseur (clamp à `range` autour du joueur), premier tick après 0,35 s (télégraphe), puis tous les `tick` pendant `lifetime`.
- `self_buff` : applique un status **au joueur**, durée dans le status, pas de hit roll.
- `dash_strike` : comme l’esquive mais distance fixe `range`, inflige l’arc au point d’arrivée, **n’a pas** d’i-frames (l’esquive reste l’outil défensif). Cooldown propre.

### 10.3 Skills branchés (chiffres de slice)

**ashen_cleave** — Fendeur. Arc 110°, scale 1,35, stamina 16, cd 0,9, range 2,2. Physique.

**ashen_shout** — Cri de fer. `self_buff` 6 s, status `iron_cry` : +40 armure, +10 % dégâts physiques infligés. Mana 12, cd 8. (Le status de buff utilise les mêmes champs ; `armor_add` est un champ optionnel du status, défaut 0. Ajouter ce champ, pas un système de buff parallèle.)

**lector_bolt** — Éclat. Projectile, pas de scale d’arme, flat fire 7–11, speed 14 m/s, lifetime 1,2 s, mana 6, cd 0,35. Hit roll oui.

**lector_ember** — Braise. Zone au curseur, range max 9 m, radius 2,2, flat fire 5 par tick, tick 0,5 s, lifetime 2,5 s, premier tick 0,35 s, status `burn` dps 3 durée 2 s. Mana 14, cd 3,5.

**night_cut** — Entaille. Arc 70°, scale 0,85, stamina 8, cd 0,38, range 1,7. Plus rapide et plus pauvre que le Fendeur.

**night_knife** — Couteau. Projectile, scale 0,55 + flat physical 3–5, speed 18, lifetime 0,8, stamina 10, cd 0,55, pierce 0. Applique `bleed` : dps physical 2, durée 3 s, tick 0,5.

Attaque de base (implicite, pas un skill de barre) : arc 50°, scale 1,0, range = `weapon.range`, cd selon APS, coût 0.

### 10.4 Reste des arbres (data seulement, non dépensable)

Chaque classe a 3 arbres × 4 skills additionnels = 12 skills non branchés + 2 branchés. Les écrire dans `skills.json` avec des chiffres cohérents, `enabled: false`. Le code de cast refuse un skill `enabled: false`. Ça permet à la session « arbres » de flipper un bool plus tard sans redessiner.

Arbres et ids (le design est fermé, les chiffres des skills désactivés peuvent être des copies scalées du skill parent ±20 %, pas besoin d’invention) :

- ashen / rend : `ashen_cleave` (on), `ashen_break`, `ashen_execute`, `ashen_ashwake`
- ashen / bulwark : `ashen_shout` (on), `ashen_posture`, `ashen_riposte`, `ashen_second_wind`
- ashen / cry : `ashen_hunt`, `ashen_shatter`, `ashen_banner`, `ashen_vaultcry`
- lector / seal : `lector_bolt` (on), `lector_name`, `lector_halo`, `lector_verdict`
- lector / ruin : `lector_ember` (on), `lector_frost`, `lector_well`, `lector_collapse`
- lector / hex : `lector_mark`, `lector_weak`, `lector_snare`, `lector_erase`
- nightwire / edge : `night_cut` (on), `night_backstab`, `night_bleedcut`, `night_gullet`
- nightwire / throw : `night_knife` (on), `night_fan`, `night_rain`, `night_wire`
- nightwire / still : `night_smoke`, `night_vial`, `night_oil`, `night_distill`

Fantasme de chacun, une ligne, à mettre en `desc_key` :

- break : le prochain coup applique +15 % dégâts subis 4 s (`damage_taken` 0,15)
- execute : scale × 1,8 si cible < 30 % HP
- ashwake : zone de feu derrière l’arc, 2 s
- posture : +80 armure, −15 % move, toggle, stamina 6/s
- riposte : 20 % de chance de renvoyer 50 % du physical en mêlée
- second_wind : tuer rend 8 % HP max
- hunt : +20 % APS 6 s
- shatter : stun 0,6 s, les ennemis stun ne bougent pas et ne télégraphent pas ; un stun interrompt un télégraphe
- banner : totem 8 s, +10 % dégâts dans 4 m (entité simple, HP 1, meurt si touchée)
- vaultcry : peur 1,2 s (les ennemis fuient), cd long
- name : bolt qui perce 1
- halo : nova radius 3,5 autour du joueur
- verdict : canalisation, hors slice même si enabled plus tard (delivery `channel` interdit tant qu’il n’est pas spécifié — laisser `enabled false` et delivery `projectile` placeholder)
- frost : zone slow 0,30
- well : zone qui tire les ennemis de 1,5 m vers le centre au premier tick (déplacement forcé dans la sim, pas un physics joint)
- collapse : zone unique gros dégâts, télégraphe 0,6 s
- mark : +12 % dégâts subis 6 s
- weak : −30 armure 5 s
- snare : slow 0,40 3 s
- erase : si la cible a `mark`, bonus flat 20 shadow
- backstab : scale × 1,6 si le joueur est dans le demi-plan arrière de l’ennemi (dot forward ennemi vers joueur > 0,3)
- bleedcut : applique bleed plus fort
- gullet : si aucun autre ennemi dans 4 m, le coup frappe 3 fois à 40 % (3 hits séparés, 3 rolls)
- fan : 3 projectiles à −20/0/+20 degrés
- rain : zone de couteaux
- wire : projectile qui revient (hors slice, enabled false, delivery projectile simple en placeholder)
- smoke : stealth 1,5 s, cassé par une attaque, les ennemis perdent la cible
- vial : zone poison radius 2
- oil : zone fire au sol derrière le dash
- distill : consomme une potion et fait son effet × 2

Le stun, la peur, le stealth et le pull sont des états d’IA (`cc`) dans `enemy` view + sim, pas des skills spéciaux. Durée, et l’IA passe en état `cc`.

---

## 11. Objets

### 11.1 Bases (liste fermée du slice)

| id | slot | tags | range | aps | dmg ou armure | req |
|---|---|---|---|---|---|---|
| axe_crude | weapon | axe | 1.8 | 1.05 | phys 7–12 | str 12 |
| axe_grave | weapon | axe | 1.9 | 0.95 | phys 11–18 | str 18 |
| mace_bell | weapon | mace | 1.7 | 1.0 | phys 8–13 | str 14 |
| sword_short | weapon | sword | 1.7 | 1.25 | phys 5–9 | dex 12 |
| dagger_wire | weapon | dagger | 1.5 | 1.55 | phys 3–6 | dex 12 |
| staff_ash | weapon | staff | 2.0 | 1.0 | phys 4–7 | int 12 |
| focus_page | offhand | focus | — | — | +8 mana, +10 % fire | int 10 |
| shield_chapel | offhand | shield | — | — | 18 armure | str 12 |
| helm_iron | helm | — | — | — | 8 armure | — |
| helm_cloth | helm | — | — | — | 2 armure, +6 mana | — |
| chest_iron | chest | — | — | — | 22 armure | str 14 |
| chest_leather | chest | — | — | — | 10 armure | dex 10 |
| chest_robe | chest | — | — | — | 3 armure, +12 mana | int 10 |
| gloves_hide | gloves | — | — | — | 4 armure | — |
| boots_hide | boots | — | — | — | 4 armure, +2 % move | — |
| amulet_pewter | amulet | — | — | — | aucun implicite | — |
| ring_iron | ring | — | — | — | aucun implicite | — |

Armes 2M : aucune au slice. L’offhand est libre. Un focus et un bouclier s’excluent parce qu’ils partagent le slot, pas via une règle spéciale.

Requirements non satisfaits : l’item s’équipe quand même **mais** ses chiffres offensifs/défensifs sont à 0 et le nom est grisé. On n’empêche pas l’équipement (moins de cas UI). Afficher « Trop lourd » / « Il te manque l’esprit » / « Trop fin » selon str/int/dex.

### 11.2 Affixes

Familles, un seul affixe par famille sur un objet.

Préfixes : `flat_phys` (2–4 / 5–8), `flat_fire` (2–4 / 4–7), `flat_armor` (4–8 / 9–14), `hp` (6–10 / 11–18), `mana` (4–8 / 9–14), `str` (1–2 / 3–4), `dex`, `int`, `vit` mêmes bandes.

Suffixes : `resist_fire`, `resist_cold`, `resist_poison` (8–12 % / 13–18 %), `ias` (4–6 % / 7–10 %), `move` (3–5 % / 6–8 %), `crit` (1–2 % / 3–4 %), `mf` (5–8 / 9–12), `thorns` (1–3 phys plats renvoyés en mêlée quand touché).

Pas de résistance foudre/ombre/physical au slice : moins de pool, des choix plus lisibles. Les dégâts lightning/shadow/poison existent pour les skills futurs ; les résistances manquantes sont un trou assumé, pas un oubli. Le ajouter = élargir le pool = diluer. Noter dans le JSON `"reserved": true` sur ces resists pour ne pas que l’agent les active « par symétrie ».

### 11.3 Uniques d’acte (3)

Tous droppables seulement par le boss final, table à poids égaux, **un** garanti en plus des autres rolls. Un second unique sur les rolls normaux du boss reste possible (poids 5).

| id | base | Hook |
|---|---|---|
| `ashen_bell` | mace_bell | Toutes les 4e attaque de base qui touche, applique un arc de 2,4 m, scale 0,6, physical, autour du joueur. Compteur persisté sur le PlayerState `bell_count`. |
| `unwritten_page` | focus_page | `lector_bolt` perce +1 et, au premier impact, tire un second bolt à +18° de dégâts × 0,5. |
| `hem_thread` | dagger_wire | Si le coup est dans le demi-plan arrière, applique `bleed` dps 4, 3 s, en plus du dégât. Vaut pour l’attaque de base et `night_cut`. |

Hooks dans **un** fichier `scripts/sim/uniques.gd`, fonctions pures appelées par le resolver. Interdit : un script par objet.

Nom français et saveur : 1 ligne dans `fr.json`. Ex. `ashen_bell.name` = « Cloche de cendre ». `ashen_bell.flavor` = « Elle sonne pour les vivants. »

### 11.4 Économie

- Or porté / or coffre. La mort taxe l’or porté seulement.
- Potion vie : achat 20 or chez le Sexton, illimité. Potion mana : 20 or. Vente d’item : `ilvl * rarity_mult` avec normal 2, magic 6, rare 16, epic 40, legendary 0 (invendable).
- Pas de repair au slice (pas de durabilité). Champ `durability` interdit : ne pas le prévoir « pour plus tard » dans le schéma.
- Identification : inutile en Normal. Ne pas coder d’objet non identifié.

---

## 12. Générateur de donjons

Fichier : `scripts/sim/dungeon.gd`. Entrée : `floor_def + seed + attempt`. Sortie : structure pure.

```
FloorResult {
  ok: bool,
  width: int,          # toujours 48
  height: int,         # toujours 48
  tiles: PackedByteArray, # row-major, 0 void, 1 floor, 2 wall, 3 cracked, 4 door
  rooms: [{ id, x, y, w, h, kind }],
  start_tile: Vector2i,
  boss_tile: Vector2i,
  stairs_tile: Vector2i,
  shrine_id: String,
  secret_tiles: Vector2i[],
  spawns: [{ stable_id, enemy_id, rank, tile }],
  traps: [{ tile, kind: "spike" }]
}
```

`kind` de salle : `start`, `combat`, `elite`, `treasure`, `shrine`, `boss`.

### 12.1 Algorithme

1. RNG seedé par `hash32("{seed}:{floor_id}:{attempt}")`.
2. Tenter de placer `room_target` rectangles (voir `floors.json`) de taille aléatoire entre 5×5 et 9×9 **intérieures**, +1 mur inclus dans le rect déposé. Séparation minimale : 2 tuiles de void entre deux rects. Max 400 essais. Rejet si hors map ou overlap de la bbox élargie.
3. Si salles placées < minimum du floor def : nouvel attempt autorisé par l’appelant, pas une boucle infinie interne. L’appelant va jusqu’à attempt 12.
4. Centres de salles. Graphe complet pondéré par distance Manhattan. **MST** (Prim). Puis ajouter 15 % des arêtes non-MST les plus courtes, arrondi vers le bas, minimum 1 arête extra s’il existe au moins 4 salles. Ça crée des boucles sans spaghetti.
5. Couloirs en L (horizontal puis vertical), largeur 1 tuile de sol, entourés de murs si la tuile était void. Ne pas écraser une salle. Une tuile de couloir est `floor`.
6. Salle `start` = salle dont le centre est le plus proche de (2, 2). Salle `boss` = salle qui maximise la **distance de graphe** (nombre d’arêtes MST+extra) depuis start, pas la distance euclidienne. En cas d’égalité, la plus loin en Manhattan.
7. Si distance de graphe start→boss < 3 : attempt invalide.
8. `stairs_tile` = tuile de sol de la salle start, adjacente à un mur, la plus proche du centre. `boss_tile` = centre de la salle boss.
9. Une salle combat la plus proche du milieu du chemin devient `elite` s’il y a ≥ 5 salles. Une salle feuille (degré 1) qui n’est ni start ni boss devient `treasure` s’il en existe une, sinon la salle combat la plus petite. Une autre feuille ou, à défaut, une combat devient `shrine` avec probabilité 0,65.
10. `cracked` : 10 % de chance, une tuile mur de la salle treasure donnant sur du void **à l’intérieur de la map**, avec une poche 3×3 de sol creusée derrière. Sinon pas de secret. Le secret n’invalide pas la connexité.
11. Pièges : sur tuiles de couloir, probabilité par tuile `trap_chance` du floor def, jamais à moins de 3 tuiles de start, jamais dans une salle. Type unique `spike`.
12. Population : voir 12.3.
13. Validation (12.2). Échec → `ok false`.

Si les 12 attempts échouent : **fallback** déterministe, `ok true`, `fallback: true` dans le résultat. Cinq salles 7×7 en ligne horizontale au milieu de la map, couloir droit, start à gauche, boss à droite, aucun piège, aucun secret. Le jeu doit rester jouable. Un compteur `fallback_count` loggé. Le test exige que le fallback passe aussi le validateur.

### 12.2 Invariants (tous testés sur 50 seeds × 4 étages)

- Toute tuile `floor` est atteignable depuis `start_tile` par 4-connexité, sans traverser `void` ni `wall`.
- `boss_tile` atteignable.
- Aucune salle avec aire intérieure < 16.
- Start ≠ boss.
- Distance de graphe ≥ 3, **sauf** fallback (exempté, mais connexité obligatoire).
- Tous les spawns sont sur `floor`.
- Pas de spawn sur `start_tile` ni sur une tuile adjacente (8-connexité).
- Nombre d’ennemis ≤ 40.
- Largeur/hauteur == 48.
- Même seed + attempt ⇒ même hash du `PackedByteArray` tiles. Le test enregistre le hash de la seed 1 / étage `narthex` / attempt 0 et le fige.

### 12.3 Population

Pour chaque salle combat : un pack de `rng 3..5` trash, types autorisés par l’étage, uniforme.  
Salle elite : 1 élite + 2 trash.  
Salle boss : 1 boss, pas de trash dans la salle au départ. Le boss peut en invoquer via son pattern, ces invokes ne sont pas des spawns de génération (ids `summon:{boss_id}:{n}`) et ne droppent pas.  
Salle start : 0 monstre.  
Salle shrine : 0.  
Salle treasure : 0 monstre, 1 coffre (drop résolu à l’ouverture comme un gardien, sans XP).  
Couloir : 0, sauf mutateur qui ne change pas cette règle. `narrow` est déjà la règle.  
Caps : si on dépasse 36 spawns, on n’ajoute plus de trash (on garde élites et boss).

Ranks : trash `normal`, elite `elite` + 1 affixe d’élite, gardien des étages 1–3 = l’élite de palier placée dans la salle elite (pas une salle en plus), boss `boss`.

**Affixes d’élite** (un tirage, poids égaux) :  

| id | Effet |
|---|---|
| `swift` | move × 1,35, télégraphe × 0,85 durée |
| `brutal` | dégâts × 1,4, move × 0,9 |
| `molten` | à la mort, zone feu radius 2,2, 12 dmg, télégraphe 0,45 s **avant** l’explosion (l’explosion est retardée, le monstre disparaît, le décal reste) |
| `warded` | +40 armure, resist feu/froid/poison +0,15 |

Pas de téléporteur, pas de mur magique au slice. Ces affixes sont célèbres et illisibles sans bon VFX. Plus tard.

### 12.4 Spikes

Tuile piège : télégraphe 0,45 s (grille rouge), puis hit arc-moins : 8 + étage×2 physical à tout acteur sur la tuile, cd 1,4 s avant réarmement. Le joueur apprend sur l’étage 3 (`trap_chance` 0,04). Étage 1 : 0. Étage 2 : 0,02. Étage 4 : 0,03 hors arène.

---

## 13. IA

États : `idle`, `alert`, `chase`, `telegraph`, `recover`, `cc`, `dead`.

Pas de behavior tree. Un `match` dans `enemy.gd` qui lit un petit struct sim.

Perception :

- Aggro : si le joueur entre dans `aggro_radius` **et** qu’un segment grille (line of sight 4-connexe, les floors seulement) relie les deux tuiles.
- Un ennemi alerté alerte ses alliés de la **même salle** immédiatement (pas tout l’étage).
- Leash : si distance > `leash` (défaut 10 m) pendant 1,5 s, retour au spawn, regen full en 3 s une fois arrivé, oublie le joueur. Pas de train de 40 monstres.
- Hors leash, état `chase` vers le joueur jusqu’à `preferred_range`.

Attaque :

- Si distance ≤ `attack_range` et cd prêt : passer en `telegraph` pendant `telegraph_s`, décal au sol dès la première frame, dégâts à la fin si le joueur est dans la forme et pas en i-frames.
- Formes : `circle` (mêlée), `line` (charge du brute), `projectile`.
- `recover` ensuite pendant `recover_s`, l’ennemi peut tourner lentement mais pas se déplacer de plus de 0,4 m.
- Les trash mêlée ont un télégraphe court (0,35 s) mais **jamais zéro**.

Séparation : les ennemis se repoussent légèrement (spring 2 m/s) pour ne pas empiler le même pixel. Pas de boids élaborés.

CC :

- stun : idle forcé, télégraphe annulé
- fear : mouvement à l’opposé du joueur, pas d’attaque
- slow : scale move
- stealth joueur : perte de cible, retour `idle` jusqu’à nouvelle perception ; une attaque du joueur casse le stealth avant le hit

---

## 14. Bestiaire de l’acte

| id | HP | def | dmg | move | aggro | range | télégraphe | notes |
|---|---|---|---|---|---|---|---|---|
| bone_thrall | 28 | 8 | phys 4–6 | 3.2 | 7 | 1.5 cercle r=1.3 | 0,35 / recover 0,4 | mêlée bête |
| crypt_bat | 14 | 4 | phys 3–4 | 5.4 | 8 | 1.2 | 0,28 / 0,25 | priorise le flanc, orbit |
| ash_cultist | 22 | 6 | fire 5–8 projectile speed 9 | 2.8 | 9 | préféré 6, attaque 7 | 0,45 cast | recule si joueur < 3 m |
| grave_brute | 70 | 14 | phys 10–14 ligne 4 m large 1,2 | 2.4 | 6 | 1.6 ou charge si > 3 m | 0,7 / 0,55 | la charge est le télégraphe ligne |
| mournful_sacristan | 420 | 18 | voir phases | 3.0 | salle entière | — | — | boss |

XP et or via la formule, monster_level selon l’étage. Ces HP sont le niveau de l’étage où ils apparaissent en masse. Sur un étage plus profond, `hp *= 1 + 0.18 * (floor_index - home_floor)` et dégâts `*= 1 + 0.10 * (floor_index - home_floor)`. Home floor : thrall 1, bat 2, cultist 3, brute 3, boss 4.

Élite : HP × 1,8, dégâts × 1,15, rayon d’affichage d’un anneau couleur affixe.  
Gardien : HP × 2,2, dégâts × 1,2, un affixe, nom propre dans fr.json.

### Boss — Sacristain endeuillé

Arène : la salle boss est forcée à **au moins** 11×11 si le générateur a tiré plus petit (agrandir vers le void, repousser les murs, revalider la connexité ; si impossible, attempt invalide).

Trois phases, seuils 70 % et 35 % HP. Annonce d’une ligne à l’écran (« Il lève la cloche. » / « Le sol se souvient. » / « Il dit ton nom. »). Pas de barre de phase cachée : la barre de vie suffit plus la ligne.

**Phase 1 — Cloche.** Toutes les 2,4 s, cercle r=1,6 sous le joueur, télégraphe 0,55 s, 12 phys. Entre temps il marche vers le joueur et a une claque mêlée cd 1,6, télégraphe 0,4, 8–11 phys.  
**Phase 2 — Sol.** Ajoute toutes les 5 s trois tuiles spike aléatoires dans l’arène, règles normales des spikes. La cloche passe à 2,0 s.  
**Phase 3 — Nom.** Invoque 2 `bone_thrall` (sans drop, sans XP) toutes les 8 s, cap 4 invokes vivants. Le boss gagne `swift`. La cloche reste.

S’il meurt, les invokes meurent, les spikes se désarment, le coffre apparaît au centre, les escaliers de l’entrée se déverrouillent (et un portail s’ouvre dans l’arène vers la ville).

Le boss ne leash pas. Si le joueur sort de la salle, la porte se ferme (tuile door qui devient wall le temps du combat — à l’entrée dans la salle boss, pas avant). Porte réouverte à la mort du boss ou à la mort du joueur.

---

## 15. UI

Minimal, lisible à 1280×720, thème sombre unique. Pas de theme Godot par défaut nu : un `Theme` avec couleurs de la section 18, coins peu arrondis (2 px), police UI 16 px minimum, titres 28 px.

HUD :

- globe vie bas gauche, mana à côté, stamina barre fine sous les deux
- deux emplacements potion
- nom du skill primaire / secondaire + cd en overlay radial simple (un ColorRect arc ou label « 1,2 s », le label suffit au slice)
- or porté
- étage + mutateur (une icône carrée 16 px + mot)
- seed en tout petit, copiable depuis la pause
- barre de boss en haut, apparaît quand le boss est en `alert` ou moins

Écrans : inventaire (papier sale, grille, tooltip comparatif), personnage (attributs + boutons +), carte (tuiles 4 px, couleurs sol/mur/non-vu, points d’intérêt), pause (reprendre, sauver, charger, abandonner l’étage, quitter).

Tooltip item : nom coloré, base, dégâts ou armure, affixes en lignes, requirement, comparaison « à la place de X : +3 dégâts max, −4 armure » sur les deux seuls chiffres arme-dps-approximatif et armure. DPS affiché = `(min+max)/2 * aps` de l’arme, plus flats. Pas un simulateur de build.

Accessibilité minimale du slice :

- option réduction du hitstop à 0
- option « télégraphes épais » × 1,35 scale
- tailles de police +2 / +4
- le jeu est pausable et lisible sans couleur seule : les raretés ont aussi un préfixe texte (`magie`, `rare`, `épique`, `légendaire`)

Pas de colorblind complet par type de dégât au slice : les télégraphes ont **une forme** différente (cercle, ligne, tuile) avant d’avoir une couleur. La forme est le canal principal.

Feedback combat :

- nombre flottant, blanc physical, orange fire, rouge bleed, gris miss (« raté »)
- flash blanc 50 ms sur l’albédo de l’acteur touché
- pas de screenshake sur trash ; 2 px, 80 ms sur élite/boss
- mort ennemi : sink 0,4 m en 0,35 s + fade, puis libère le pool

---

## 16. Sauvegarde

Chemin : `user://saves/slot0.json`. Un seul slot au slice. Écriture atomique : écrire `slot0.json.tmp`, puis rename. Godot : `FileAccess` + replace.

```
{
  "version": 1,
  "saved_at_unix": 0,
  "checksum": "fnv1a64-hex",
  "run": { }
}
```

Checksum = FNV-1a 64 du canonical JSON du champ `run` (clés triées, pas d’espaces). Si ça diverge au load : refuser le fichier, message « Sauvegarde illisible », ne pas crasher, ne pas réparer en silence.

Load d’une `version` ≠ 1 : refuser. Pas de migrator au slice.

Sauvegarde interdite pendant les 0,2 s après un hit (éviter un fichier à un état demi-mort non voulu) — non, l’inverse : on **peut** sauver n’importe quand hors menu de mort. La mort n’écrit pas une sauvegarde « mort » : elle recharge le snapshot d’entrée d’étage, qui a été écrit en entrant. Donc l’entrée d’étage doit avoir été sauvée. Si le joueur alt-F4 après un clear de salle, il reprend mid-floor grâce au snapshot périodique.

Écritures : entrée étage, toutes les 20 s si dirty, level-up, changement d’équipement, F5, retour ville, mort du boss.

---

## 17. Contenu — budget chiffré

| Catégorie | Slice | Plus tard, pas maintenant |
|---|---|---|
| Classes jouables | 3 | occultiste |
| Skills réellement castables | 6 + attaque de base | le reste du JSON |
| Bases d’items | 17 | sets, 2M |
| Affixes | 21 | resists réservées |
| Uniques | 3 | uniques d’étages |
| Ennemis | 4 + boss | actes 2–3 |
| Élite affixes | 4 | téléporteur, etc. |
| Mutateurs | 5 | — |
| Sanctuaires | 4 | — |
| Pièges | 1 | jets, flèches |
| Étage fait main | la ville | — |
| Étages générés | 4 | actes suivants |
| PNJ | 1 | marchand séparé, forgeron |
| Lignes de lore | 12 | — |
| Répliques | 6 | — |

Acte 2 et 3 : **une phrase chacun** dans ce fichier, pour figer le ton, pas pour les construire.

- Acte 2, les Galeries : eau noire, cultistes devenus majoritaires, mutateur d’inondation qui ralentit. Boss : la Chose du puits.
- Acte 3, l’Abîme ouvert : ciel souterrain, ombre comme type principal, boss : le Nom qui manque.

Quand ces actes seront faits, ils **réutilisent** le générateur. Seuls `floors.json`, le bestiaire et un boss pattern changent. Si un acte exige un nouveau delivery de skill, on spécifie le delivery avant de coder.

---

## 18. Direction visuelle et pipeline d’assets

### 18.1 Look

Dark fantasy lisible, pas réaliste. Masses simples, silhouettes fortes, peu de détail de surface. Référence mentale : diorama de plomb peint, Diablo 1 en volume, pas Diablo 4 cinématique.

Palette (sRGB) :

| Rôle | Hex |
|---|---|
| vide / brouillard | `#0e0c10` |
| pierre | `#2c2830` |
| pierre claire | `#4a4450` |
| sol praticable | `#3a342c` |
| sang / vie | `#8f2d2d` |
| mana | `#2f6f86` |
| or | `#d4a017` |
| feu | `#e07a3d` |
| froid | `#8fb7d6` |
| poison | `#6b8f3e` |
| ombre / télégraphe magique | `#7a4ea3` |
| magic item | `#6aa8ff` |
| rare | `#f4d35e` |
| epic | `#c77dff` |
| legendary | `#ff7a18` |

Brouillard de distance discret (fog Godot) couleur vide, début ~14 m, fin ~28 m. Une lumière directionnelle faible (`#c5ccd6`, énergie ~0,6) + au plus **6** OmniLights chaudes par étage sur des supports de salle (torche = un cylindre + une lumière, pas un mesh généré). L’étage 4 mutateur mourning baisse l’énergie directionnelle à 0,35. Les télégraphes sont unshaded, émissifs, toujours lisibles.

### 18.2 Remplacement d’art

Priorité 0, slice : capsules (ennemi), prisme (joueur), cylindres (piliers), cubes (murs), quads émissifs (télégraphes). **Un jeu moche et clair bat un jeu joli et cassé.**

Priorité 1, optionnelle, jamais bloquante : packs **CC0 Kenney** si les URLs répondent. Les chercher sur `https://kenney.nl/assets` au moment du téléchargement. Candidats habituels : kits donjon / château en GLB, `Impact Sounds`, `RPG Audio`. Si une URL 404, on n’invente pas un miroir, on reste en primitive. Licence CC0 respectée, crédit dans `CREDITS.md`.

Priorité 2, session A seulement, Muse 3D :

Un prompt = un objet = un dossier. Style commun, recopié **mot pour mot** en tête de chaque prompt :

> Stylized dark-fantasy game asset, diorama miniature, chunky readable silhouette, matte painted material, limited palette of desaturated stone, dried blood, dull gold, no photorealism, no thin parts, no base pedestal, no text, whole object visible, front three-quarter view.

Liste fermée, dans cet ordre, Nano d’abord, Pro seulement pour les trois persos et le boss si le quota le permet :

1. `player_ashen` — humanoid ash-knight, great shoulder, short axe in hand as **one fused mesh** (still unrigged)
2. `player_lector` — robed reader, book fused to hand, tall silhouette
3. `player_nightwire` — lean hooded figure, dagger fused
4. `enemy_thrall` — bone thrall, hunched, long arms
5. `enemy_bat` — fat crypt bat, wings half open fused
6. `enemy_cultist` — hooded ash cultist, lantern fused
7. `enemy_brute` — grave brute, bell fragment as weapon fused
8. `boss_sacristan` — tall mourner, cracked bell instead of head
9. `prop_chest`
10. `prop_shrine`
11. `prop_stairs`
12. `prop_sexton` — tired old man, lantern, fused, town only

Interdit en session A : tuiles de sol, murs modulaires, VFX, armes séparées « au cas où », variantes de couleur. Les variantes de couleur sont un `albedo` modulate dans Godot.

Échelle : après import, la hauteur du perso doit mesurer **1,7 m** (axe Y). Le code de spawn fait ce rescale une fois, stocke le facteur, ne le devine pas à chaque frame.

Animation sans squelette :

- idle : bob Y sin 0,04 m à 1,5 Hz
- marche : bob 0,06 m + lean 4° dans la direction de vitesse
- attaque : l’acteur entier se translate de 0,25 m vers la cible sur la première moitié du windup et revient (squash 0,9)
- hit : flash emission
- mort : rotation X 80° + sink
- cast : scale Y 1,08 bref

C’est assez pour lire l’action. Un rig viendra le jour où un outil le produit vraiment. Pas avant.

### 18.3 Polices

Deux polices OFL seulement :

- titres : une serif à jambages (si téléchargement Google Fonts / Fontsource impossible, la police par défaut Godot **mais** avec un theme resserré)
- UI : une sans lisible

Pas de police bitmap Diablo. Pas de pack douteux.

---

## 19. Audio

Bus : `Master`, `Music`, `SFX`, `UI`. Sliders dans la pause, persistés dans `user://settings.cfg` (pas dans la sauvegarde de run).

- 1 boucle ville, 1 boucle donjon, 1 sting boss. 30–60 s, niveau bas, −14 dB sous les SFX.
- SFX minimum : swing, hit flesh, hit whiff, death, dodge, potion, pickup, levelup, telegraph start, spike, UI click.

Source : Kenney Impact / RPG Audio CC0 si présents, sinon **pas de beep synthétisé humiliant en boucle**. Mieux vaut le silence sur un event manquant qu’un bip. Le code joue le son s’il existe, return sinon.

Pas de musique dynamique par layer au slice. Le sting boss se lance à l’entrée de l’arène et coupe la boucle donjon ; à la mort du boss, retour boucle, sting de fin optionnel un shot.

---

## 20. Performance

Cibles sur machine modeste intégrée, 1080p :

- 60 fps dans une salle de 8 ennemis + 6 projectiles
- pas d’allocation de Dictionary dans le tick de projectile (réutiliser un struct / un objet poolé)
- générateur d’un étage < 50 ms en debug sur seed normale
- load d’une sauvegarde < 200 ms hors import de textures

Si un frame time dépasse, on coupe des lumières avant de « optimiser le langage ».

---

## 21. Tests

`tests/run.gd` charge les autres et imprime `PASS` ou `FAIL nom raison`. Exit code 0/1.

Obligatoires :

1. `test_combat` — les exemples figés de la section 9.8, le plancher à 1, l’esquive qui annule, l’armure qui ignore le feu, le cap de crit à 0,50, le whiff hors de portée au moment du hit.
2. `test_dungeon` — 50 seeds (1..50) × 4 floor ids, invariants 12.2, seed 1 hash figé, fallback forcé (fonction `build_fallback`) valide.
3. `test_path` — A* trouve un chemin connu sur une map toy 8×8, et retourne vide si bloqué. Coût uniquement orthogonal (4-connexe), pas de diagonale : le mouvement visuel peut couper un coin **seulement** si les deux tuiles adjacentes sont libres. Spécifier ça dans `path.gd` : diagonale autorisée ssi les deux orthogonales du coin sont floor.
4. `test_loot` — 2000 kills de trash seed fixe : proportion d’items dans une bande large (pas un test de chi² fragile) : entre 3 % et 20 % de kills avec au moins un item. Un kill de boss produit exactement ≥ 1 item de `unique_id` non null. Même seed de drop ⇒ même item (instance hors id peut différer : **figer base_id, rarity, affix ids et values**).
5. `test_save` — roundtrip d’un Run synthétique, checksum faux rejeté, version 999 rejetée.
6. `test_xp` — table section 9.6.

Pas de test screenshot. Pas de test qui ouvre une fenêtre.

Commande documentée dans `README.md` :

```
godot --headless -s res://tests/run.gd
```

Le README dit aussi comment trouver le binaire Godot. Si `godot` n’est pas dans le PATH, l’agent le note dans `STATUS.md` et lance le chemin réel. Il n’écrit pas « tests ok » sans les avoir lancés.

---

## 22. `AGENTS.md` (copier tel quel à la racine)

````markdown
# Shadows of the Abyss — agent contract

Read `docs/SPEC.md` before editing. It is the source of truth. Spec version 2.0.0.

## Stack
- Godot 4.4+, GDScript only. No C#, no GDExtension, no required plugins.
- 3D world, XZ ground, Y up. Orthographic camera.
- Do not hardcode WASD diagonals. Use the camera-basis snippet in SPEC section 7.

## Architecture
- `scripts/sim/` is pure: no Node, no scene tree, no awaits, no global randf/randi.
- Balance numbers live in `data/*.json` only.
- View scripts display sim results. They do not invent combat rules.
- Autoloads allowed: `Game`, `EventBus`, `SaveManager`. Nothing else.
- EventBus signals are the closed list in SPEC section 8.2.

## Scope control
- The only goal is the current session's "Done when".
- Do not add classes, acts, crafting, networking, dialogue trees, or skeletal animation.
- Do not generate 3D assets unless the current session is Session A.
- Prefer primitive meshes. Missing art is not a failure. Missing tests are.
- If a spec rule is impossible, write `DEVIATIONS.md` with the error. Do not silently substitute Unity patterns, NavigationServer, or a new framework.
- Disabled skills stay `enabled: false`. Do not wire them "while you are there".

## Combat facts you will get wrong if you guess
- Armor mitigates physical only.
- Zones do not roll hit chance. Projectiles do. I-frames cancel both.
- Minimum damage is 1 only when raw > 0.
- Basic attacks deal damage at 55% of the cooldown, not on press.
- Dodge i-frames are 0.16s inside a 0.32s dash. Dodge does not cross walls.
- Clicking the ground never auto-attacks nearby enemies.

## Dungeon facts
- 4-connected walk. Validator must pass. 12 attempts then the linear fallback.
- Boss room is farthest in graph distance, not Euclidean.
- Same seed must produce the same tile hash.

## Assets
- Muse 3D: one static unrigged mesh per call, saved under `generated_models/`. No rigs, no animation clips, no tilesets.
- Rescale heroes to 1.7m tall once.
- Animate by bob / lunge / flash / sink only.

## Parallelism
- Never have two writers on `scripts/view/player.gd`, `scripts/sim/combat.gd`, or `scripts/sim/dungeon.gd`.
- Safe to fan out only when the session says so, one owner folder per agent.
- Data JSON and tests for a system ship in the same change as the system.

## Done
- Run `godot --headless -s res://tests/run.gd` and paste the result into `STATUS.md`.
- `STATUS.md` lists what is playable, what is primitive, and the spec sections touched.
- Do not claim feel targets are met unless a human playtest happened. You may claim test targets.
````

---

## 23. Rôles d’agents (optionnel)

Fichier `.muse/agents.json`, à n’utiliser que si le CLI local connaît `--agents` ou l’équivalent documenté par la version installée. Ne pas inventer une syntaxe si la doc locale diffère : adapter les champs, garder les rôles.

```json
{
  "sim": {
    "description": "Implements one pure sim module and its headless tests. Give it the spec section and the target filenames. It must not edit scenes or view scripts.",
    "prompt": "You implement a single pure GDScript module under scripts/sim plus its test. No Node, no scene tree, no global RNG. Numbers come from data JSON. When finished, run the headless test runner if Godot is available and report pass/fail with the exact numbers.",
    "model": "muse-ember-1.1",
    "effort": "high"
  },
  "view": {
    "description": "Implements one Godot view scene that calls into sim. Give it the scene path and the sim API it may call.",
    "prompt": "You wire a Godot 4 view to an existing sim API. You do not change combat formulas. Primitive meshes are correct. Camera-relative movement uses the basis snippet. You do not add autoloads.",
    "model": "muse-ember-1.1",
    "effort": "high"
  },
  "data": {
    "description": "Writes or extends JSON data files to match SPEC tables exactly. Does not invent extra affixes, classes, or enemies.",
    "prompt": "You only edit files under data/ and data/locale/fr.json. Match SPEC tables. Do not enable skills that the spec marks disabled. Keep JSON stable and ordered.",
    "model": "muse-ember-1.1",
    "effort": "medium"
  }
}
```

Le lead qui planifie peut être Muse Wonder / le modèle par défaut de la session. Les sous-agents n’écrivent pas le même fichier. Sessions 0 à 2 : **pas de fan-out**. Un seul agent, le cœur est trop couplé.

Fan-out autorisé à partir de la session 3, tâches exemples : `data` écrit les JSON, `view` fait le HUD, `sim` est déjà figé. Pas l’inverse.

---

## 24. Sessions

Chaque session se termine par `STATUS.md` mis à jour. On ne commence pas la suivante si les tests rouges ne sont pas expliqués dans `DEVIATIONS.md`.

### Session 0 — projet qui boote

**Goal :** le dépôt Godot s’ouvre, la ville primitive s’affiche, WASD caméra-relatif déplace un prisme, le test runner existe et passe un test trivial `assert true`.

Prompt :

```
Lis docs/SPEC.md et AGENTS.md.
Session 0 seulement.
Crée le projet Godot 4.4+ GDScript, la structure de dossiers de la section 8, les autoloads Game, EventBus, SaveManager vides mais typés, l’input map de la section 7, une scène town avec sol, lumière, caméra orthographique spec, et un joueur prisme qui se déplace en WASD selon le snippet caméra (pas de diagonale hardcodée).
Ajoute tests/run.gd qui passe.
Écris README (commande de test) et STATUS.md.
Ne crée aucun ennemi, aucun loot, aucun mesh généré.
```

**Done when :** F5 Godot montre la ville et le prisme se déplace vers le haut de l’écran quand on presse W. Test headless vert.

### Session 1 — combat pur + un mannequin

**Goal :** le resolver passe les tests figés, et dans une scène de test un mannequin ennemi télégraphie un cercle puis retire de la vie.

Prompt :

```
Session 1 du SPEC. Implémente scripts/sim/combat.gd, stats.gd, xp.gd selon les formules des sections 9 et 9.8 et 10.3 (skills branchés seulement).
Données minimales dans data/balance.json, skills.json, classes.json, status_effects.json.
Tests test_combat et test_xp verts.
Scène de test (pas la ville) : joueur prisme, un ennemi capsule bone_thrall avec l’IA section 13 réduite à chase + telegraph cercle. Dégâts via CombatResolver, pas via des signaux de collision au feeling.
Pas d’inventaire, pas de donjon.
```

**Done when :** tests combat/xp verts. En jeu, le télégraphe est visible avant la perte de vie, l’esquive pendant les i-frames annule le coup.

### Session 2 — un étage

**Goal :** générateur + vue boîtes + population thrall.

Prompt :

```
Session 2. scripts/sim/dungeon.gd et path.gd conformes à la section 12.
Tests 50 seeds + hash figé de la seed 1 narthex attempt 0.
Scène floor : reconstruire les tuiles en cubes (mur) et dalles (sol), spawn joueur sur start, thralls sur spawns, escalier visuel verrouillé.
Pas de boss complexe : un thrall elite en salle boss suffit pour CE test, mais le champ enemy_id du boss de l’étage 4 doit déjà être mournful_sacristan dans les data — tu peux ne pas encore coder ses phases.
Ne touche pas aux formules de combat sauf bug démontré.
```

**Done when :** seed 1 rejouable, invariants verts, le joueur peut tuer un étage de thralls.

### Session 3 — loot, inventaire, level-up

Fan-out autorisé : un agent `data` (items, affixes, locale), un agent `view` UI, le lead garde `loot.gd` et le wiring joueur. Ils ne partagent pas de fichier.

**Done when :** un drop magic s’équipe, les dégâts changent, un level-up donne 5 points, les tests loot et xp passent.

### Session 4 — les trois classes + bestiaire + boss

**Done when :** les 6 skills du slice se lancent, les 4 ennemis ont leur pattern, le boss a 3 phases, le coffre garantit un des 3 uniques, et le hook de l’unique obtenu est visible en jeu (compteur, pierce, ou bleed).

### Session 5 — ville, meta, sauvegarde, UI restante

**Done when :** le parcours section 5 points 1 à 15 est faisable. `test_save` vert. Mort = même seed, or −10 %. F5/F9 ok.

### Session 6 — playtest humain et tuning

Pas de feature. L’humain joue 3 runs. On note les TTK réels dans `STATUS.md`. On édite **seulement** `data/balance.json` et les HP/dégâts de `enemies.json` pour rentrer dans les bandes de la section 3. Un commit par constante touchée, message du type `tune: thrall hp 28 -> 24, stood-still TTK was 9s`.

### Session A — art, après le gate

Seulement si la session 5 est vraiment jouable.

Prompt type, **un objet par message**, pas les 12 d’un coup :

```
Crée un seul mesh 3D texturé, qualité Nano.
[coller le style commun section 18.2]
Objet : bone thrall, hunched humanoid skeleton, long arms, chunky, no pedestal, no text.
Sauve le GLB dans generated_models/. Ne remplace pas le gameplay. Ajoute un chargement optionnel : si le GLB existe, l’ennemi l’utilise, sinon la capsule reste. Rescale hauteur 1,5 m pour ce monstre (le boss et les joueurs sont à 1,7 ; la chauve-souris à 0,8).
```

Puis, message suivant séparé : brancher ce GLB. Ne pas mixer génération et refactor.

### Session B — plus tard, hors de ce contrat

Dans l’ordre, chacune avec sa propre spec courte avant code :

1. Rangs de skills et dépense de points (1 point par level à partir de 2, pas les attributs).
2. Cauchemar / Enfer = mutateurs globaux chiffrés, pas de nouveau contenu.
3. Craft à 3 recettes maximum (salvage, reroll values, add affix).
4. Acte 2 en réutilisant le générateur.
5. Sets, seulement s’il reste de la place mentale.

Chaque session B réécrit son « Done when » dans `docs/SESSION_B.md` avant la première ligne de code. Ce fichier n’existe pas encore. Ne pas le créer pendant les sessions 0–5.

---

## 25. Checklist de playtest (humain)

Cocher dans `STATUS.md`.

- [ ] W envoie bien vers le haut de l’écran, pas vers le nord monde
- [ ] Z et A fonctionnent (AZERTY)
- [ ] Clic au sol ne déclenche pas d’attaque
- [ ] Clic ennemi court puis frappe, et s’arrête si on reclique au sol
- [ ] Télégraphe visible au moins ~0,3 s avant les dégâts du thrall
- [ ] Esquive à travers le télégraphe : 0 dégât
- [ ] Esquive dans un mur : pas de passage
- [ ] Potion soigne, cooldown perceptible
- [ ] Un objet bleu change un chiffre dans le tooltip et en jeu
- [ ] Level-up : le bouton + vit augmente la vie max
- [ ] Étage 1 sans mutateur, étage 4 en mourning, seed affichée identique après F5
- [ ] Mort : on revient à l’entrée, les monstres sont revenus, l’or a baissé, le coffre de ville non
- [ ] Boss : les 3 phrases apparaissent, le coffre contient un nom légendaire, l’effet se voit sur le prochain combat
- [ ] 1280×720 : HUD entier lisible
- [ ] Aucune erreur rouge dans la console Godot pendant une run complète

---

## 26. Risques

| Risque | Signe | Parade déjà dans la spec |
|---|---|---|
| L’agent construit un MMO | nouveaux autoloads, dossier `network/` | AGENTS.md + non-objectifs |
| Donjon cassé | softlock | fallback + tests 50 seeds |
| Combat illisible | dégâts au frame 0 | télégraphe obligatoire, hit à 55 % |
| Quota 3D brûlé | dossier generated_models plein avant le slice | session A après gate, 12 objets |
| Persos sans anim | mesh statue | animation procédurale imposée |
| Balance infinie | l’agent « améliore » les HP | session 6 seule a le droit de tuner, avec TTK notés |
| Save corrompue | crash au load | checksum, refus propre |
| Deux agents, un fichier | merge pourri | pas de fan-out avant session 3, owners nommés |
| Godot absent sur la machine de build | tests non lancés | STATUS doit contenir la sortie réelle ou « Godot introuvable » |

---

## 27. Prompt maître (si une seule session longue est tentée)

À n’utiliser que si l’humain refuse le découpage. Moins fiable que les sessions 0–5. Muse Wonder, effort max, `/goal` = vertical slice section 5.

```
You are implementing Shadows of the Abyss, a Godot 4.4 isometric ARPG.
Read AGENTS.md and docs/SPEC.md completely before writing code.
Implement Sessions 0 through 5 in order, inside this single run.
Stop after each session's tests pass and append STATUS.md.
Do not implement Session A, crafting, extra classes, or Acts 2–3.
Primitive meshes only.
The definition of done is SPEC section 5, all 15 points, plus a green
`godot --headless -s res://tests/run.gd`.
If a rule conflicts with your taste, the spec wins.
```

---

## 28. Ce qui a été laissé volontairement ouvert

Peu de choses. Si l’agent bloque vraiment :

- le choix Jolt vs GodotPhysics (D01)
- le pack Kenney exact présent ce jour-là
- le modèle Muse précis (`Wonder`, `Spark`, `Ember`) selon l’abonnement
- la police OFL précise si le réseau ne répond pas

Tout le reste est fermé. Un agent qui demande « quelle classe voulez-vous en premier » n’a pas lu le contrat. La réponse est : les trois, slice section 10, et on commence par le déplacement.
