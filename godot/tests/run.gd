extends SceneTree
const Combat = preload("res://scripts/sim/combat.gd")
const Movement = preload("res://scripts/sim/movement.gd")
const Design = preload("res://scripts/sim/design.gd")
const Arena = preload("res://scripts/sim/arena.gd")
const Dungeon = preload("res://scripts/sim/dungeon.gd")
const Expedition = preload("res://scripts/sim/expedition.gd")
var failures: int = 0

func check(condition: bool, label: String) -> void:
	if not condition:
		failures += 1
		push_error(label)

func _initialize() -> void:
	var balance: Variant = JSON.parse_string(FileAccess.get_file_as_string("res://data/balance.json"))
	if not balance is Dictionary:
		push_error("Missing or invalid balance.json")
		quit(1)
		return
	check(absf(Combat.hit_chance(70, 10, balance) - (0.5 + 60.0 / 180.0)) < 0.0001, "hit chance")
	check(absf(Combat.mitigate(100, "physical", 20, 0, balance) - 100.0 * 100.0 / 120.0) < 0.0001, "physical")
	check(Combat.mitigate(100, "fire", 500, 0.5, balance) == 50, "fire ignores armor")
	check(Combat.mitigate(100, "fire", 0, -0.2, balance) == 120, "negative resistance")
	check(Combat.mitigate(0, "physical", 0, 0, balance) == 0, "zero damage")
	check(Combat.mitigate(0.2, "physical", 0, 0, balance) == 1, "minimum damage")
	check(Combat.mitigate(100, "physical", 500, 0, balance, true) == 100, "DoT ignores armor")
	var xp := {1:40, 2:129, 5:617, 10:2004, 20:6513, 30:12976, 40:21162}
	for level in xp:
		check(Combat.xp_to_next(level, balance) == xp[level], "xp level %s" % level)
	var camera_basis := Basis.from_euler(Vector3(deg_to_rad(-52), deg_to_rad(45), 0))
	var right: Vector3 = Movement.wish(camera_basis, Vector2(1, 0))
	var forward: Vector3 = Movement.wish(camera_basis, Vector2(0, 1))
	check(right.dot(camera_basis.x) > 0.99, "D goes right")
	check(forward.dot(camera_basis.y) > 0.5, "W goes up on screen")
	check(Movement.wish(camera_basis, Vector2(1, 1)).length() <= 1.0001, "diagonal speed cap")
	var design: Variant = JSON.parse_string(FileAccess.get_file_as_string("res://data/design_v3.json"))
	if not design is Dictionary:
		check(false, "V3 design data")
	else:
		check(Design.basic_reward("ashen", true, false, design)["stamina"] == 4.0, "Cendrier basic reward")
		check(Design.basic_reward("lector", true, false, design)["mana"] == 6.0, "Liseuse basic reward")
		check(Design.basic_reward("nightwire", true, true, design)["stamina"] == 5.0, "Fil-de-nuit rear reward")
		check(Design.basic_reward("nightwire", false, true, design)["stamina"] == 0.0, "miss has no reward")
		check(is_equal_approx(Design.vow_damage(100.0,true,design),120.0), "vow damage")
		var base_weights := Design.rarity_weights("boss",0,design)
		var boosted_weights := Design.rarity_weights("boss",150,design)
		check(boosted_weights[4] > base_weights[4], "MF raises boss legendary probability")
		check(Design.rarity_weights("guardian",150,design)[4] == 0.0, "guardian legendary restriction")
	var config: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://data/arena.json"))
	var classes: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://data/classes.json"))
	var arena := Arena.new(config,balance,design,classes,"ashen",42)
	arena.enemy_pos = Vector2(1,0)
	arena.tick(1.0/60,Vector2.ZERO,false,false)
	check(arena.windup > 0, "enemy announces attack")
	var health: float = arena.hp
	arena.tick(0.1,Vector2.ZERO,false,false)
	check(arena.hp == health, "warning does no immediate damage")
	arena.tick(0.3,Vector2.ZERO,false,false)
	check(arena.hp < health, "standing in warning takes damage")
	arena.tick(1.0/60,Vector2(1,0),false,true)
	check(arena.stamina < 100 and arena.immunity > 0, "dodge costs stamina and grants immunity")
	var floors: Array = JSON.parse_string(FileAccess.get_file_as_string("res://data/floors.json"))
	for seed_value in range(1,51):
		for floor_index in range(1,5):
			var plan: Dictionary = Dungeon.generate(seed_value,floor_index,floors)
			var again: Dictionary = Dungeon.generate(seed_value,floor_index,floors)
			check(plan["tiles"]==again["tiles"],"native generation deterministic")
			var path: Array[Vector2i] = Dungeon.astar(plan["tiles"],plan["start"],plan["boss"])
			check(not path.is_empty(),"native boss reachable")
			var objectives: int = 0
			for spawn in plan["spawns"]:
				check(Dungeon.walkable(plan["tiles"],spawn["tile"]),"native spawn walkable")
				if spawn["rank"]=="boss" or spawn["rank"]=="guardian":objectives+=1
			check(objectives==1,"native unique objective")
			check(plan["spawns"].size()<=40,"native spawn cap")
	var campaign:Dictionary=JSON.parse_string(FileAccess.get_file_as_string("res://data/campaign.json"))
	for selected in ["ashen","lector","nightwire","vigile"]:
		var run:=Expedition.new(campaign,balance,design,classes,floors,selected,12)
		check(run.floor_index==1 and run.hp==run.max_hp,"native expedition starts")
		check(run.enemies.size()>0,"native expedition populated")
		run.pos=Expedition.center(run.plan["boss"])
		run.interact()
		check(run.floor_index==1,"native exit locked")
		var guardian:Dictionary={}
		for enemy in run.enemies:
			if enemy["rank"]=="guardian":guardian=enemy;break
		check(not guardian.is_empty(),"native guardian exists")
		run.hit_enemy(guardian,10000,"physical",false)
		check(run.objective_dead and run.drops.size()>0,"native guardian reward")
		run.interact()
		check(run.floor_index==2,"native descent after guardian")
		run.tick(1.0/60,Vector2.ZERO,run.pos,false,false,false,true)
		check(run.immunity>0 and run.stamina<100,"native dodge")
		run.gold=101;run.outcome="dead";run.interact()
		check(run.gold==90 and run.floor_index==2 and run.outcome=="play","native restart")
		var snapshot:Dictionary=JSON.parse_string(JSON.stringify(run.snapshot()))
		var restored:=Expedition.new(campaign,balance,design,classes,floors,selected,12)
		check(restored.restore(snapshot),"native snapshot restored")
		check(restored.gold==run.gold and restored.floor_index==run.floor_index and restored.enemies.size()==run.enemies.size(),"native snapshot parity")
		check(restored.rng.state==run.rng.state,"native RNG restored")
		var malformed:Dictionary=snapshot.duplicate(true)
		malformed["floor"]=99
		check(not restored.restore(malformed),"native invalid snapshot rejected")
	var catalog:Dictionary=Expedition.Catalog.read_catalog()
	check(catalog["skills"].size()==42 and catalog["affixes"].size()==17 and catalog["bases"].size()==17 and catalog["uniques"].size()==3,"native catalog counts")
	var item_rng:=RandomNumberGenerator.new()
	item_rng.seed=42
	for i in range(1000):
		var it:=Expedition.Catalog.make_item(catalog,item_rng,i%5,1+i%20)
		check(Expedition.Catalog.valid_item(catalog,it),"native rolled item valid")
	var build:=Expedition.new(campaign,balance,design,classes,floors,"ashen",42)
	build.level=7;build.skill_points=6
	check(build.learn("ashen_execute") and build.assign_skill("ashen_execute",0),"learn assign native skill")
	check(not build.learn("lector_bolt"),"reject foreign skill")
	check(build.learn("ashen_second_wind") and not build.learn("ashen_second_wind"),"passive rank capped")
	build.shrine_kind="blood";build.shrine_pos=build.pos;build.hp=build.max_hp
	check(build.use_shrine() and build.shrine_bonus==60 and not build.use_shrine(),"blood shrine once")
	var snap:Dictionary=JSON.parse_string(JSON.stringify(build.snapshot()))
	var loaded:=Expedition.new(campaign,balance,design,classes,floors,"ashen",42)
	check(loaded.restore(snap) and loaded.selected_skills[0]=="ashen_execute" and loaded.shrine_used,"native talent and shrine persistence")
	for seed_number in range(1,101):
		var m2:=Design.floor_mutator(seed_number,2)
		var m3:=Design.floor_mutator(seed_number,3)
		check(m2!=m3 and Design.floor_mutator(seed_number,4)=="mourning","native mutators deterministic nonrepeat")
	var retry:=Expedition.new(campaign,balance,design,classes,floors,"ashen",22)
	var victim:Dictionary=retry.enemies[0]
	retry.hit_enemy(victim,10000,"physical",false)
	var xp_before:int=retry.xp
	var kills_before:int=retry.kills
	var drops_before:int=retry.drops.size()
	retry.outcome="dead";retry.interact()
	retry.hit_enemy(retry.enemies[0],10000,"physical",false)
	check(retry.xp==xp_before and retry.kills==kills_before and retry.drops.size()==drops_before,"no death farming; pending rewards preserved")
	retry.attribute_points=3
	check(retry.allocate_attribute("vit") and retry.gear["attrs"]["vit"]==15,"native attribute allocation")
	for selected in ["ashen","lector","nightwire","vigile"]:
		var combat_run:=Expedition.new(campaign,balance,design,classes,floors,selected,12)
		combat_run.level=7;combat_run.skill_points=40;combat_run.allocated={"str":20,"dex":20,"int":20};combat_run.refresh_gear()
		for s in catalog["skills"]:
			if s["classId"]!=selected:continue
			check(combat_run.learn(s["id"]),"learn "+str(s["id"]))
			if s["passive"]!="":continue
			var slot:int= combat_run.selected_skills.find(s["id"])
			if slot<0:slot=0
			if combat_run.selected_skills[slot]!=s["id"]:
				check(combat_run.assign_skill(s["id"],slot),"assign "+str(s["id"]))
			combat_run.skill_cds.clear();combat_run.mana=combat_run.max_mana;combat_run.stamina=100;combat_run.windup=0;combat_run.potions.assign([2,2])
			combat_run.potion_cd=0;combat_run.zones.clear();combat_run.projectiles.clear()
			if not s["tags"].is_empty() and not s["tags"].any(func(tag:String)->bool:return combat_run.gear["tags"].has(tag)):continue
			combat_run.cast(slot==0,combat_run.pos+Vector2(1,0))
			check(combat_run.skill_cds.has(s["id"]),"cast "+str(s["id"]))
	var forge:=Expedition.new(campaign,balance,design,classes,floors,"ashen",22)
	forge.gold=500;forge.essence=30
	forge.inventory.append(Expedition.Catalog.make_item(catalog,item_rng,0,5))
	var base_id:String=forge.inventory[0]["baseId"]
	check(forge.forge_item(0,"promote") and forge.inventory[0]["baseId"]==base_id and forge.inventory[0]["rarity"]==1,"promotion retains base")
	check(forge.forge_item(0,"enchant") and Expedition.Catalog.valid_item(catalog,forge.inventory[0]),"enchant valid")
	check(forge.salvage(0) and forge.inventory.is_empty(),"salvage consumes item")
	forge.inventory.append(Expedition.Catalog.make_item(catalog,item_rng,4,7))
	check(not forge.salvage(0) and not forge.forge_item(0,"promote"),"unique protected")
	forge.level=7;forge.ranks["ashen_cleave"]=3
	check(forge.choose_specialization("bourreau") and forge.specialization_multiplier("physical","arc")>1.0,"specialization applies")
	check(not forge.choose_specialization("incendiaire"),"foreign specialization rejected")
	var old_hp:float=forge.hp
	forge.shrine_kind="blood";forge.shrine_pos=forge.pos
	check(forge.use_shrine() and is_equal_approx(forge.hp,maxf(1.0,old_hp*0.8)),"blood current hp parity")
	var restored_forge:=Expedition.new(campaign,balance,design,classes,floors,"ashen",22)
	check(restored_forge.restore(JSON.parse_string(JSON.stringify(forge.snapshot()))) and restored_forge.specialization=="bourreau" and restored_forge.essence==forge.essence,"forge persisted")
	var extended:=Expedition.new(campaign,balance,design,classes,floors,"ashen",22)
	extended.floor_index=4;extended.outcome="win"
	check(extended.continue_campaign() and extended.floor_index==5 and extended.floors.size()==8,"Act II unlocked")
	for i in range(5,9):
		extended.load_floor(i)
		check(not Dungeon.astar(extended.tiles,extended.plan["start"],extended.plan["boss"]).is_empty(),"expansion floor reachable")
		var boss_count:int=0
		for e in extended.enemies:
			if e["rank"]=="boss":boss_count+=1
		check(boss_count==(1 if i in [6,8] else 0),"expansion boss placement")
	extended.outcome="win"
	check(extended.start_challenge() and extended.challenge_tier==1 and extended.floor_index==7,"challenge unlocked")
	var restored_extension:=Expedition.new(campaign,balance,design,classes,floors,"ashen",22)
	check(restored_extension.restore(JSON.parse_string(JSON.stringify(extended.snapshot()))) and restored_extension.challenge_tier==1 and restored_extension.campaign_extended,"expansion save")
	var actor_visual:=preload("res://scripts/actor_visual.gd").new()
	root.add_child(actor_visual)
	actor_visual.configure("ashen")
	check(actor_visual.rig.get_bone_count()==15 and actor_visual.skinned.skin!=null and actor_visual.skinned.mesh.get_surface_count()>0,"native skinned humanoid")
	var vertex_arrays:Array=actor_visual.skinned.mesh.surface_get_arrays(0)
	check(vertex_arrays[Mesh.ARRAY_BONES].size()==vertex_arrays[Mesh.ARRAY_VERTEX].size()*4,"four skin weights per vertex")
	actor_visual.animate(0.1,true,0.5)
	check(actor_visual.rig.get_bone_pose_rotation(2)!=Quaternion.IDENTITY,"animated skeleton pose")
	check(actor_visual.rig.get_bone_parent(7)==2 and actor_visual.rig.get_bone_parent(9)==7,"hierarchical elbow and hand")
	check(actor_visual.rig.get_bone_pose_rotation(7)!=Quaternion.IDENTITY,"elbow animation")
	actor_visual.configure("crypt_bat")
	check(actor_visual.rig.get_bone_count()==3,"bat rig")
	actor_visual.free()
	var regent:=Expedition.new(campaign,balance,design,classes,floors,"ashen",22)
	regent.floor_index=4;regent.outcome="win";regent.continue_campaign();regent.load_floor(8)
	var regent_enemy:Dictionary={}
	for e in regent.enemies:
		if e["rank"]=="boss":regent_enemy=e;break
	regent_enemy["hp"]=float(regent_enemy["max_hp"])*0.5
	regent.bell_timer=0;regent.spike_timer=99;regent.summon_timer=99
	regent.boss_patterns(regent_enemy,0.1)
	check(regent.warnings.size()==1 and float(regent.warnings[0]["delay"])>=0.9,"Regent announces a single readable special attack")
	var challenge_run:=Expedition.new(campaign,balance,design,classes,floors,"ashen",22)
	challenge_run.load_extension()
	var previous_health:float=0
	for tier in range(1,21):
		challenge_run.floor_index=8;challenge_run.outcome="win"
		check(challenge_run.start_challenge() and challenge_run.challenge_tier==tier,"challenge unlock %d"%tier)
		for index in [7,8]:
			challenge_run.load_floor(index)
			check(not Dungeon.astar(challenge_run.tiles,challenge_run.plan["start"],challenge_run.plan["boss"]).is_empty(),"challenge path %d:%d"%[tier,index])
		var boss:Dictionary={}
		for e in challenge_run.enemies:
			if e["rank"]=="boss":boss=e;break
		check(float(boss["max_hp"])>previous_health,"challenge HP scales %d"%tier)
		previous_health=float(boss["max_hp"])
		challenge_run.pos=Expedition.center(challenge_run.plan["boss"]);challenge_run.objective_dead=true;challenge_run.drops.clear()
		var old_essence:int=challenge_run.essence
		challenge_run.interact()
		check(challenge_run.outcome=="win" and challenge_run.highest_challenge==tier and challenge_run.essence==old_essence+3+tier,"challenge reward %d"%tier)
		challenge_run.interact()
		check(challenge_run.essence==old_essence+3+tier,"challenge reward guarded")
	check(not challenge_run.start_challenge(),"endgame tier cap")
	var loaded_challenge:=Expedition.new(campaign,balance,design,classes,floors,"ashen",22)
	check(loaded_challenge.restore(JSON.parse_string(JSON.stringify(challenge_run.snapshot()))) and loaded_challenge.highest_challenge==20,"challenge record persistence")
	var nav:=Expedition.new(campaign,balance,design,classes,floors,"lector",99)
	nav.load_floor(3)
	nav.enemies.clear()
	nav.set_click(Expedition.center(nav.plan["boss"]))
	for step in range(6000):
		nav.tick(1.0/60,Vector2.ZERO,nav.goal,false,false,false,false)
		if nav.pos.distance_to(Expedition.center(nav.plan["boss"]))<0.25:break
	check(nav.pos.distance_to(Expedition.center(nav.plan["boss"]))<0.25,"clearance-aware native navigation seed 99")
	var storage:=Expedition.new(campaign,balance,design,classes,floors,"ashen",22)
	storage.inventory.append(Expedition.Catalog.make_item(catalog,item_rng,2,7))
	var item_before:Dictionary=storage.inventory[0].duplicate(true)
	check(storage.stash_item(0) and storage.inventory.is_empty() and storage.stash.size()==1,"protected stash transfer")
	var stored:=Expedition.new(campaign,balance,design,classes,floors,"ashen",22)
	check(stored.restore(JSON.parse_string(JSON.stringify(storage.snapshot()))) and stored.stash.size()==1,"stash persistence")
	check(stored.retrieve_item(0) and stored.stash.is_empty() and stored.inventory[0]["baseId"]==item_before["baseId"],"stash retrieval")
	var saver:=preload("res://scripts/autoload/save_manager.gd").new()
	check(saver.slot_path(0)!=saver.slot_path(1) and saver.slot_path(2,".backup")=="user://saves/slot2.backup.json","save slots distinct, slot zero compatible")
	var valid_snapshot:Dictionary=storage.snapshot()
	check(not saver.decode(saver.encode(valid_snapshot)).is_empty(),"valid save envelope")
	for malformed in ["null","[]","{}","{\"version\":{}}","{\"version\":1,\"payload\":9}"]:
		check(saver.decode(malformed).is_empty(),"malformed envelope rejected")
	var invalid_class:Dictionary=valid_snapshot.duplicate(true);invalid_class["class"]="unknown"
	check(saver.decode(saver.encode(invalid_class)).is_empty(),"unknown save class rejected")
	var invalid_seed:Dictionary=valid_snapshot.duplicate(true);invalid_seed["seed"]="invalid"
	check(saver.decode(saver.encode(invalid_seed)).is_empty(),"invalid seed rejected")
	var malformed_run:Dictionary=valid_snapshot.duplicate(true);malformed_run["potions"]=[1.5,2]
	var rejected:=Expedition.new(campaign,balance,design,classes,floors,"ashen",22)
	check(not rejected.restore(malformed_run),"fractional potions rejected")
	check(retry.bestiary.size()==1 and retry.achievements.has("first_blood"),"bestiary and achievements awarded once")
	var journal_run:=Expedition.new(campaign,balance,design,classes,floors,"ashen",22)
	journal_run.hit_enemy(journal_run.enemies[0],10000,"physical",false)
	var journal_copy:=Expedition.new(campaign,balance,design,classes,floors,"ashen",22)
	check(journal_copy.restore(JSON.parse_string(JSON.stringify(journal_run.snapshot()))) and journal_copy.bestiary==journal_run.bestiary and journal_copy.achievements==journal_run.achievements,"bestiary and achievements persist with gold drops")
	check(saver.validated_sim(saver.decode(saver.encode(valid_snapshot)))!=null,"portable native envelope fully validated")
	for key in ["floor","challenge_tier","layout_version","gold","run_damage","specialization","completed_chapters"]:
		var corrupt:Dictionary=valid_snapshot.duplicate(true);corrupt[key]={"bad":true}
		check(saver.validated_sim(corrupt)==null,"malformed native field rejected: "+key)
	check(saver.decode("x".repeat(4*1024*1024+1)).is_empty(),"oversized save rejected")
	var relic_run:=Expedition.new(campaign,balance,design,classes,floors,"ashen",22)
	relic_run.level=7;relic_run.gold=500;relic_run.essence=100
	for relic_base in ["helm_iron","chest_iron","gloves_hide"]:
		var item:=Expedition.Catalog.make_item(catalog,item_rng,2,7)
		item["baseId"]=relic_base;item["name"]=relic_base
		relic_run.inventory.append(item)
		check(relic_run.inscribe_item(relic_run.inventory.size()-1,"ward"),"forge sigil "+relic_base)
		check(relic_run.equip_item(relic_run.inventory.size()-1),"equip sigil "+relic_base)
	check(relic_run.gear["sets"].get("ward",0)==3,"three active pieces")
	check(relic_run.gold==290 and relic_run.essence==64,"sigil recipe cost")
	var forged_copy:=Expedition.new(campaign,balance,design,classes,floors,"ashen",22)
	check(forged_copy.restore(JSON.parse_string(JSON.stringify(relic_run.snapshot()))) and forged_copy.gear["sets"].get("ward",0)==3,"sigil save roundtrip")
	var contract_run:=Expedition.new(campaign,balance,design,classes,floors,"ashen",22)
	check(contract_run.choose_contract("cartographer") and not contract_run.choose_contract("hunter"),"one contract per floor")
	for i in range(80):contract_run.discovered[str(i)]=true
	contract_run.objective_dead=true
	check(contract_run.claim_contract() and not contract_run.claim_contract() and contract_run.essence==8,"contract reward once")
	var contract_copy:=Expedition.new(campaign,balance,design,classes,floors,"ashen",22)
	check(contract_copy.restore(JSON.parse_string(JSON.stringify(contract_run.snapshot()))) and contract_copy.contract_claimed and not contract_copy.claim_contract(),"contract claim persisted")
	var epilogue_run:=Expedition.new(campaign,balance,design,classes,floors,"vigile",22)
	epilogue_run.load_extension();epilogue_run.load_floor(8);epilogue_run.outcome="win"
	check(epilogue_run.continue_epilogue() and epilogue_run.floor_index==9 and epilogue_run.floors.size()==10,"optional fourth act unlock")
	var epilogue_copy:=Expedition.new(campaign,balance,design,classes,floors,"vigile",22)
	check(epilogue_copy.restore(JSON.parse_string(JSON.stringify(epilogue_run.snapshot()))) and epilogue_copy.epilogue_loaded and epilogue_copy.floor_index==9,"fourth act save migration")
	epilogue_run.load_floor(10);epilogue_run.outcome="win"
	check(epilogue_run.start_challenge() and epilogue_run.floor_index==7,"challenge after fourth act")
	epilogue_run.load_floor(8);epilogue_run.objective_dead=true;epilogue_run.pos=Expedition.center(epilogue_run.plan["boss"]);epilogue_run.interact()
	check(epilogue_run.outcome=="win" and epilogue_run.floor_index==8,"endgame still ends at floor eight")
	var decor_root:=Node3D.new()
	var decorator=preload("res://scripts/art_director.gd")
	var decor:Dictionary=decorator.decorate(decor_root,[{"center":Vector2i(5,5),"radius":3,"kind":"start"},{"center":Vector2i(10,10),"radius":3,"kind":"boss"},{"center":Vector2i(15,15),"radius":2,"kind":"shrine"},{"center":Vector2i(20,20),"radius":2,"kind":"treasure"}],Color("#55545a"))
	check(decor["blocks"]==55 and decor["batches"]==3 and decor["lights"]==4,"environment decorative blocks share three material batches")
	check(decor_root.get_child_count()==7,"decor mesh instances and light budget")
	decor_root.free()
	saver.free()
	print("Godot foundation checks; failures: ", failures)
	quit(1 if failures else 0)
