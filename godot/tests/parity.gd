extends SceneTree
const Expedition=preload("res://scripts/sim/expedition.gd")
const Catalog=preload("res://scripts/sim/catalog.gd")
var failures:int=0
var assertions:int=0
func data(name:String)->Variant:
	return JSON.parse_string(FileAccess.get_file_as_string("res://data/"+name+".json"))
func check(ok:bool,label:String)->void:
	assertions+=1
	if not ok:failures+=1;push_error(label)
func make_run(id:String)->RefCounted:
	return Expedition.new(data("campaign"),data("balance"),data("design_v3"),data("classes"),data("floors"),id,12)
func item(base:String,rarity:int,affixes:Array=[],unique:String="")->Dictionary:
	return {"baseId":base,"name":base,"rarity":rarity,"ilvl":7,"affixes":affixes,"uniqueId":unique,"power":1.0}
func isolated_enemy(run:RefCounted,offset:Vector2=Vector2(1,0))->Dictionary:
	run.enemies.clear()
	run.spawn_enemy("bone_thrall","normal",run.pos+offset,false)
	var e:Dictionary=run.enemies[0]
	e["hp"]=10000.0;e["max_hp"]=10000.0;e["recover"]=100.0;e["facing"]=Vector2.RIGHT
	return e

func _initialize()->void:
	var rules:Dictionary=data("balance")
	var contract:Array=data("combat_contract")
	check(contract.size()>=18,"shared combat fixture count")
	var combat=preload("res://scripts/sim/combat.gd")
	for row in contract:
		var a:Array=row["args"]
		var actual:float=NAN
		match row["kind"]:
			"hit":actual=combat.hit_chance(a[0],a[1],rules)
			"crit":actual=combat.crit_chance(a[0],a[1],rules)
			"mitigate":actual=combat.mitigate(a[0],a[1],a[2],a[3],rules)
		check(absf(actual-float(row["expected"]))<0.00001,"shared combat "+str(row))
	var catalog:=Catalog.read_catalog()
	for a in catalog["affixes"]:
		var cls:Dictionary=data("classes")["ashen"]
		var v:float=float(a["tiers"][0][0])
		var base:=Catalog.derive(catalog,cls,{})
		var gear:=Catalog.derive(catalog,cls,{"ring1":item("ring_iron",1,[{"id":a["id"],"value":v}])})
		var expected:float=v
		var actual:float=0
		match a["stat"]:
			"flat","resist":
				var key:String="flat" if a["stat"]=="flat" else "res"
				expected=v/100.0 if key=="res" else v
				actual=float(gear[key].get(a["damage"],0))
			"attr":actual=float(gear["attrs"][a["attr"]])-float(base["attrs"][a["attr"]])
			"ias","move","crit":
				expected=v/100.0;actual=float(gear[a["stat"]])-float(base[a["stat"]])
			_:actual=float(gear[a["stat"]])-float(base[a["stat"]])
		check(is_equal_approx(actual,expected),"affix "+str(a["id"]))
	for s in catalog["skills"]:
		var run:=make_run(s["classId"])
		run.level=7;run.skill_points=40;run.allocated={"str":30,"dex":30,"int":30};run.refresh_gear()
		if s["passive"]!="":
			check(run.learn(s["id"]) and not run.learn(s["id"]),"passive "+str(s["id"]))
			continue
		if not s["tags"].is_empty() and not s["tags"].any(func(tag:String)->bool:return run.gear["tags"].has(tag)):
			for b in catalog["bases"]:
				if b["slot"]=="weapon" and b["tags"].any(func(tag:String)->bool:return s["tags"].has(tag)):
					run.equipment["weapon"]=item(b["id"],0);run.refresh_gear();break
		check(run.learn(s["id"]),"learn "+str(s["id"]))
		var slot:int=run.selected_skills.find(s["id"])
		if slot<0:slot=0;run.assign_skill(s["id"],slot)
		var e:=isolated_enemy(run)
		var initial:float=float(e["hp"])
		var observed:bool=false
		for attempt in range(8):
			run.mana=run.max_mana;run.stamina=100;run.hp=run.max_hp*0.25
			run.skill_cds.clear();run.projectiles.clear();run.zones.clear();run.windup=0;run.dodge_timer=0;run.potion_cd=0;run.potions.assign([2,2])
			run.cast(slot==0,e["pos"])
			check(run.skill_cds.has(s["id"]),"cast "+str(s["id"]))
			if s["delivery"]=="self":
				observed=run.buffs.has(s["id"]) or run.shred or run.stealth_timer>0 or run.potions[0]==1
			else:
				for i in range(80):
					run.tick(1.0/60.0,Vector2.ZERO,e["pos"],false,false,false,false)
					if float(e["hp"])<initial or not e.get("effects",{}).is_empty():observed=true;break
			if observed:break
		check(observed,"observable behavior "+str(s["id"]))
	for kind in ["blood","ash","thirst","name"]:
		var run:=make_run("ashen")
		run.shrine_kind=kind;run.shrine_pos=run.pos;run.hp=run.max_hp*0.5;run.mana=run.max_mana
		run.inventory.append(item("ring_iron",1,[{"id":"hp","value":6}]))
		var hp:float=run.hp;var mana:float=run.mana
		check(run.use_shrine() and not run.use_shrine(),"shrine once "+kind)
		match kind:
			"blood":check(is_equal_approx(run.hp,hp*0.8) and run.shrine_bonus==60,"blood effect")
			"ash":check(run.inventory.is_empty() and int(run.equipment["weapon"]["rarity"])==1,"ash sacrifice")
			"thirst":check(run.hp==run.max_hp and run.mana==mana-30,"thirst effect")
			"name":check(run.shrine_slow==45 and run.discovered.size()==run.tiles.count(1),"name reveal")
	var bell:=make_run("ashen")
	bell.equipment["weapon"]=item("mace_bell",4,[],"ashen_bell");bell.refresh_gear()
	var primary:=isolated_enemy(bell)
	bell.spawn_enemy("bone_thrall","normal",bell.pos+Vector2(0,1.8),false)
	var secondary:Dictionary=bell.enemies[1];secondary["hp"]=1000.0;secondary["max_hp"]=1000.0
	bell.bell_hits=3
	for i in range(20):
		bell.melee(Vector2.RIGHT,1.9,50,1,true)
		if bell.bell_hits>=4:break
	check(float(secondary["hp"])<1000.0,"ashen bell fourth hit splash")
	var wire:=make_run("nightwire")
	wire.equipment["weapon"]=item("dagger_wire",4,[],"hem_thread");wire.refresh_gear()
	var wire_target:=isolated_enemy(wire)
	for i in range(20):
		wire.melee(Vector2.RIGHT,1.9,50,1,true)
		if wire_target.get("effects",{}).has("bleed"):break
	check(wire_target.get("effects",{}).has("bleed"),"hem thread rear bleed")
	var page:=make_run("lector")
	page.equipment["offhand"]=item("focus_page",4,[],"unwritten_page");page.refresh_gear()
	var page_target:=isolated_enemy(page)
	var split:bool=false
	for i in range(15):
		page.projectiles.clear();page.skill_cds.clear();page.mana=page.max_mana
		page.cast(false,page_target["pos"])
		check(page.projectiles.size()==1,"page launches one original bolt")
		for tick in range(12):
			page.tick(1.0/60,Vector2.ZERO,page_target["pos"],false,false,false,false)
			if page.projectiles.size()>=2:split=true;break
		if split:break
	check(split,"page splits after successful contact")
	var passive:=make_run("ashen")
	passive.ranks["ashen_second_wind"]=1;passive.hp=passive.max_hp*0.4
	var victim:=isolated_enemy(passive)
	victim["hp"]=1;var before:float=passive.hp
	passive.hit_enemy(victim,100,"physical",false)
	check(passive.hp>before,"second wind heal")
	passive.ranks["ashen_riposte"]=1
	var attacker:=isolated_enemy(passive);var start_hp:float=attacker["hp"]
	for i in range(40):
		passive.hp=passive.max_hp;passive.player_damage(4,"physical",attacker["id"])
		if float(attacker["hp"])<start_hp:break
	check(float(attacker["hp"])<start_hp,"riposte reflect")
	var portable=preload("res://scripts/sim/portable.gd")
	var payload:String=JSON.stringify(data("portable_fixture"))
	var code:String=JSON.stringify({"format":"sota-checkpoint-v1","payload":payload,"checksum":payload.sha256_text()})
	var migrated:RefCounted=portable.import_run(code)
	check(migrated!=null,"shared checkpoint accepted")
	if migrated!=null:
		check(migrated.floor_index==5 and migrated.class_id=="vigile" and migrated.attribute_points==18 and migrated.protected_gold==250 and migrated.specialization=="vigile_bastion","checkpoint progression")
		check(migrated.potions==[2,4] and migrated.equipment["weapon"]["baseId"]=="mace_bell","checkpoint items")
		check(not portable.export_run(migrated).is_empty(),"checkpoint re-export")
		check(make_run("vigile").restore(migrated.snapshot()),"checkpoint native snapshot validates")
	check(portable.import_run(code.replace("vigile","bad"))==null,"checkpoint corruption rejected")
	print("PARITY ",JSON.stringify({"skills":catalog["skills"].size(),"affixes":catalog["affixes"].size(),"shrines":4,"uniques":3,"assertions":assertions,"failures":failures}))
	quit(1 if failures>0 else 0)
