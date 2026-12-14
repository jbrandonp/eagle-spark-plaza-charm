extends RefCounted
## Integrated native vertical-slice experiment. Presentation is separate.
const Dungeon = preload("res://scripts/sim/dungeon.gd")
const Combat = preload("res://scripts/sim/combat.gd")
const Design = preload("res://scripts/sim/design.gd")
const Catalog = preload("res://scripts/sim/catalog.gd")
const Relics=preload("res://scripts/sim/relics.gd")
const CONTRACTS:Dictionary={"cartographer":{"name":"Cartographe","description":"Révéler 80 cases de la carte","target":80,"reward":8},"hunter":{"name":"Chasseur","description":"Vaincre 8 créatures non invoquées","target":8,"reward":8},"pilgrim":{"name":"Pèlerin","description":"Utiliser un sanctuaire et vaincre le gardien","target":1,"reward":10}}
var contract_id:String=""
var contract_claimed:bool=false
var catalog:Dictionary=Catalog.read_catalog()
var crafting:Dictionary=JSON.parse_string(FileAccess.get_file_as_string("res://data/crafting.json"))
var essence:int=0
var specialization:String=""
var equipment:Dictionary={}
var gear:Dictionary={}
var allocated:Dictionary={}
var ranks:Dictionary={}
var selected_skills:Array=[]
var shrine_used:bool=false
var shrine_kind:String=""
var shrine_pos:=Vector2.ZERO
var shrine_bonus:float=0
var shrine_slow:float=0
var protected_gold:int=0
var attribute_points:int=0
var mutator:String=""
var discovered:Dictionary={}
var rewarded:Dictionary={}
var floor_kills:int=0
var chest_opened:bool=false
var chest_pos:=Vector2.ZERO
var attack_buffer:float=0
var dodge_buffer:float=0
var secondary_buffer:float=0
var primary_buffer:float=0
var run_damage:float=0
var run_potions:int=0
var run_dodges:int=0
var last_revealed:=Vector2i(-999,-999)
var input_aim:=Vector2.ZERO
var layout_version:int=2
var expansion_data:Dictionary=JSON.parse_string(FileAccess.get_file_as_string("res://data/expansion.json"))
var campaign_extended:bool=false
var epilogue_loaded:bool=false
var epilogue_data:Dictionary=JSON.parse_string(FileAccess.get_file_as_string("res://data/epilogue.json"))
var challenge_tier:int=0
var highest_challenge:int=0
var boss_recovery:float=0.0
var bell_hits:int=0
var shred:bool=false
var skill_cds:Dictionary={}
var buffs:Dictionary={}
var stealth_timer:float=0
var rules: Dictionary
var balance: Dictionary
var design: Dictionary
var classes: Dictionary
var floors: Array
var rng := RandomNumberGenerator.new()
var seed_value: int
var class_id: String
var floor_index: int = 1
var plan: Dictionary
var tiles: PackedByteArray
var pos := Vector2.ZERO
var facing := Vector2(0,1)
var hp: float
var max_hp: float
var mana: float
var max_mana: float
var stamina: float = 100
var armor: float = 0
var move_speed: float
var attack_rating: float
var gold: int = 0
var level: int = 1
var xp: int = 0
var skill_points: int = 0
var primary_rank: int = 1
var secondary_rank: int = 1
var potions: Array[int] = [1,1]
var inventory: Array[Dictionary] = []
var stash:Array[Dictionary]=[]
var weapon_power: float = 1
var weapon_name: String = "Arme de départ"
var enemies: Array[Dictionary] = []
var warnings: Array[Dictionary] = []
var projectiles: Array[Dictionary] = []
var zones: Array[Dictionary] = []
var drops: Array[Dictionary] = []
var route: Array[Vector2i] = []
var goal: Vector2 = Vector2.ZERO
var has_goal: bool = false
var target_id: int = -1
var next_id: int = 0
var attack_cd: float = 0
var windup: float = 0
var attack_dir := Vector2.ZERO
var primary_cd: float = 0
var secondary_cd: float = 0
var buff_timer: float = 0
var dodge_timer: float = 0
var dodge_dir := Vector2.ZERO
var immunity: float = 0
var regen_pause: float = 0
var potion_cd: float = 0
var objective_dead: bool = false
var outcome: String = "play"
var message: String = ""
var deaths: int = 0
var kills: int = 0
var seconds: float = 0
var vow: bool = false
var bell_timer: float = 1.2
var spike_timer: float = 4
var summon_timer: float = 5
var boss_engaged: bool = false
var exit_warning: bool = false
var lore_seen: Array[String] = []
var lore_nodes: Array[Dictionary] = []
var lore_data: Array = []
var story:Dictionary={}
var completed_chapters:Array[int]=[]
var bestiary:Dictionary={}
var achievements:Array[String]=[]

func _init(campaign:Dictionary, combat:Dictionary, traits:Dictionary, class_data:Dictionary, floor_data:Array, selected:String, seed_number:int)->void:
	rules=campaign.duplicate(true)
	balance=combat
	design=traits
	classes=class_data
	floors=floor_data.duplicate(true)
	class_id=selected if classes.has(selected) else "ashen"
	seed_value=seed_number
	rng.seed=seed_value
	var c:Dictionary=classes[class_id]
	max_hp=float(c["base_hp"])+float(c["attrs"]["vit"])*float(c["hp_per_vit"])
	max_mana=float(c["base_mana"])+float(c["attrs"]["nrg"])*float(c["mana_per_nrg"])
	move_speed=float(c["move"])
	attack_rating=float(c["base_ar"])+float(c["attrs"]["dex"])*2
	selected_skills=catalog["starter"][class_id].duplicate()
	for id in selected_skills:ranks[id]=1
	for base in catalog["bases"]:
		if base["id"]==c["weapon"]:
			equipment["weapon"]={"baseId":base["id"],"name":base["name"],"rarity":0,"ilvl":1,"affixes":[],"uniqueId":"","power":1.0}
	refresh_gear()
	load_floor(1)

static func center(tile:Vector2i)->Vector2:
	return Vector2((tile.x+0.5)*2,(tile.y+0.5)*2)

static func tile_of(p:Vector2)->Vector2i:
	return Vector2i(floori(p.x/2),floori(p.y/2))

func load_floor(index:int)->void:
	floor_index=index
	contract_id="";contract_claimed=false
	mutator=Design.floor_mutator(seed_value,index)
	plan=Dungeon.generate(seed_value+challenge_tier*7919,index,floors,mutator if layout_version>=2 else "narrow")
	discovered.clear();last_revealed=Vector2i(-999,-999);floor_kills=0;chest_opened=false;chest_pos=Vector2.ZERO
	attack_buffer=0;dodge_buffer=0;primary_buffer=0;secondary_buffer=0
	for room in plan["rooms"]:
		if room["kind"]=="treasure":chest_pos=center(room["center"])
	tiles=plan["tiles"]
	pos=center(plan["start"])
	enemies.clear()
	warnings.clear()
	projectiles.clear()
	zones.clear()
	drops.clear()
	route.clear()
	has_goal=false
	target_id=-1
	next_id=0
	hp=max_hp
	mana=max_mana
	stamina=100
	attack_cd=0
	windup=0
	primary_cd=0
	secondary_cd=0
	buff_timer=0
	dodge_timer=0
	immunity=0
	regen_pause=0
	potion_cd=0
	bell_timer=1.2
	spike_timer=4
	summon_timer=5
	boss_engaged=false
	boss_recovery=0.0
	objective_dead=false
	exit_warning=false
	outcome="play"
	for spawn in plan["spawns"]:
		spawn_enemy(String(spawn["enemy"]),String(spawn["rank"]),center(spawn["tile"]),false)
	message="%s — trouve le gardien."%floors[index-1]["name"]
	if not story.is_empty():message=story["chapters"][index-1]["intro"]
	place_lore()
	shrine_used=false
	shrine_bonus=0;shrine_slow=0;stealth_timer=0;shred=false;buffs.clear();skill_cds.clear()
	shrine_kind="";shrine_pos=Vector2.ZERO
	for room in plan["rooms"]:
		if room["kind"]=="shrine":
			shrine_pos=center(room["center"])
			shrine_kind=["blood","ash","thirst","name"][posmod(seed_value+index,4)]
			break
	reveal_nearby()

func spawn_enemy(kind:String,rank:String,at:Vector2,summoned:bool)->void:
	if enemies.size()>=40:
		for i in range(enemies.size()-1,-1,-1):
			if bool(enemies[i]["summoned"]) and float(enemies[i]["hp"])<=0:enemies.remove_at(i)
	if enemies.size()>=40:return
	var e:Dictionary=rules["enemies"][kind]
	var mult:Dictionary=rules["rank"][rank]
	var depth:float=maxf(0,floor_index-float(e["home"]))
	var maximum:float=float(e["hp"])*float(mult["hp"])*(1+0.18*depth)*(1.15 if mutator=="tithe" else 1.0)*(1.0+challenge_tier*float(expansion_data["endgame"]["hpPerTier"]))
	enemies.append({"id":next_id,"kind":kind,"rank":rank,"pos":at,"home":at,"hp":maximum,"max_hp":maximum,"damage":float(e["damage"])*float(mult["damage"])*(1+0.10*depth)*(1.0+challenge_tier*float(expansion_data["endgame"]["damagePerTier"])),"cd":0.5,"recover":0.0,"facing":Vector2(0,1),"route":[],"path_cd":0.0,"bleed":0.0,"bleed_time":0.0,"summoned":summoned})
	if rank=="elite":
		var affix:String=["swift","brutal","molten","warded"][posmod(seed_value+floor_index+next_id,4)]
		enemies.back()["affix"]=affix
		if affix=="brutal":enemies.back()["damage"]*=1.4
	next_id+=1

func valid_position(p:Vector2,radius:float=0.28)->bool:
	for d in [Vector2.ZERO,Vector2(radius,0),Vector2(-radius,0),Vector2(0,radius),Vector2(0,-radius)]:
		if not Dungeon.walkable(tiles,tile_of(p+d)):return false
	return true

func slide(at:Vector2,delta:Vector2,radius:float=0.28)->Vector2:
	var n:int=maxi(1,ceili(delta.length()/0.2))
	var part:=delta/float(n)
	for i in range(n):
		if valid_position(at+part,radius):at+=part
		elif valid_position(at+Vector2(part.x,0),radius):at.x+=part.x
		elif valid_position(at+Vector2(0,part.y),radius):at.y+=part.y
	return at

func clear_line(a:Vector2,b:Vector2)->bool:
	var n:int=maxi(1,ceili(a.distance_to(b)/0.3))
	for i in range(n+1):
		if not Dungeon.walkable(tiles,tile_of(a.lerp(b,float(i)/float(n)))):return false
	return true

func walk_line(a:Vector2,b:Vector2)->bool:
	var n:int=maxi(1,ceili(a.distance_to(b)/0.2))
	for i in range(n+1):
		if not valid_position(a.lerp(b,float(i)/float(n))):return false
	return true

func enemy_by_id(id:int)->Dictionary:
	for e in enemies:
		if int(e["id"])==id and float(e["hp"])>0:return e
	return {}

func set_click(at:Vector2)->void:
	if outcome!="play":return
	target_id=-1
	for e in enemies:
		if float(e["hp"])>0 and at.distance_to(e["pos"])<0.8:
			target_id=int(e["id"])
			at=e["pos"]
			break
	goal=at
	has_goal=Dungeon.walkable(tiles,tile_of(at))
	route=Dungeon.astar(tiles,tile_of(pos),tile_of(at)) if has_goal else []

func move_direction(wish:Vector2)->Vector2:
	if wish.length()>0.05:
		has_goal=false
		target_id=-1
		route.clear()
		return wish.limit_length()
	if target_id>=0:
		var e:=enemy_by_id(target_id)
		if e.is_empty():target_id=-1;has_goal=false
		else:
			goal=e["pos"]
			if pos.distance_to(goal)<=float(gear.get("range",1.4)) and clear_line(pos,goal):return Vector2.ZERO
			if walk_line(pos,goal):return pos.direction_to(goal)
			if route.is_empty() or route.back()!=tile_of(goal):route=Dungeon.astar(tiles,tile_of(pos),tile_of(goal))
	if not has_goal:return Vector2.ZERO
	if pos.distance_to(goal)<0.14:has_goal=false;return Vector2.ZERO
	if walk_line(pos,goal):return pos.direction_to(goal)
	while not route.is_empty() and pos.distance_to(center(route[0]))<0.18:route.pop_front()
	if route.is_empty():
		var safe_goal:=center(tile_of(goal))
		return pos.direction_to(safe_goal) if pos.distance_to(safe_goal)>0.15 and walk_line(pos,safe_goal) else Vector2.ZERO
	if not walk_line(pos,center(route[0])):
		var current_center:=center(tile_of(pos))
		if pos.distance_to(current_center)>0.15:return pos.direction_to(current_center)
	return pos.direction_to(center(route[0]))

func hit_enemy(e:Dictionary,raw:float,kind:String,can_miss:bool=true,bleed:float=0)->bool:
	if float(e["hp"])<=0:return false
	var def:Dictionary=rules["enemies"][e["kind"]]
	if e["rank"]=="boss" and pos.distance_to(center(plan["boss"]))>9:return false
	if can_miss and rng.randf()>Combat.hit_chance(attack_rating,float(def["defense"]),balance):return false
	if raw<=0:return true
	var attrs:Dictionary=gear.get("attrs",{})
	if can_miss:
		raw+=maxf(0,(float(attrs.get("str",10))-10)*0.25) if kind=="physical" else maxf(0,(float(attrs.get("int",10))-10)*0.3)
	var damage:=Combat.mitigate(raw*(1.25 if shrine_bonus>0 and kind=="physical" else 1.0)*(1.0+enemy_effect(e,"taken"))*(1.0+buff_value("dmg") if kind=="physical" else 1.0),kind,float(def["armor"])+enemy_effect(e,"armor")+(40.0 if e.get("affix","")=="warded" else 0.0),0.15 if e.get("affix","")=="warded" and kind!="physical" else 0.0,balance)
	if can_miss and rng.randf()<Combat.crit_chance(float(gear.get("attrs",{}).get("dex",10)),float(gear.get("crit",0)),balance):damage*=1.5
	if kind=="physical" and shred and can_miss:damage*=1.15;shred=false
	e["hp"]=maxf(0,float(e["hp"])-damage)
	if bleed>0:
		e["bleed"]=maxf(float(e["bleed"]),bleed)
		e["bleed_time"]=3.0
	if float(e["hp"])<=0:kill_enemy(e)
	return true

func kill_enemy(e:Dictionary)->void:
	if bool(e["summoned"]):return
	if e.get("affix","")=="molten" and warnings.size()<24:
		warnings.append({"source":e["id"],"pos":e["pos"],"shape":"circle","direction":Vector2.ZERO,"radius":2.1,"delay":0.9,"left":0.9,"damage":e["damage"],"type":"fire","allow_dead":true})
	floor_kills+=1
	var reward_id:String="%d:%d"%[floor_index,int(e["id"])]
	if rewarded.has(reward_id):
		if e["rank"] in ["guardian","boss"]:finish_objective(e)
		return
	rewarded[reward_id]=true
	kills+=1
	var creature:String=e["kind"]
	bestiary[creature]=int(bestiary.get(creature,0))+1
	unlock_achievement("first_blood")
	if kills>=100:unlock_achievement("hundred")
	if int(ranks.get("ashen_second_wind",0))>0:hp=minf(max_hp,hp+max_hp*0.08)
	var rank:String=e["rank"]
	var mult:Dictionary=rules["rank"][rank]
	xp+=floori((6+4*(floor_index+1))*float(mult["xp"]))
	while level<30 and xp>=Combat.xp_to_next(level,balance):
		xp-=Combat.xp_to_next(level,balance)
		level+=1
		skill_points+=1
		attribute_points+=3
		refresh_gear()
		hp=max_hp
		mana=max_mana
		stamina=100
	if level>=30:xp=0
	var amount:int=roundi(rng.randi_range(2,5)*(floor_index+1)*(1.25 if vow else 1.0)*(1.4 if mutator=="tithe" else 1.0))
	drops.append({"pos":e["pos"],"gold":amount,"rarity":-1,"power":0.0,"name":""})
	var chance:float=(0.12 if rank=="normal" else 0.6 if rank=="elite" else 1.0)
	if rng.randf()<chance:
		var rarity:int=roll_rarity(rank)
		if rank=="guardian":rarity=maxi(2,rarity)
		if rank=="boss":rarity=4
		var preferred:String={"ashen":"ashen_bell","lector":"unwritten_page","nightwire":"hem_thread","vigile":"ashen_bell"}[class_id] if rank=="boss" else ""
		var item:=Catalog.make_item(catalog,rng,rarity,level+floor_index,preferred)
		drops.append({"pos":Vector2(e["pos"])+Vector2(0.35,0),"gold":0,"rarity":rarity,"power":1.0,"name":item["name"],"item":item})
	if rank=="guardian" or rank=="boss":finish_objective(e)

func unlock_achievement(id:String)->void:
	if not achievements.has(id):achievements.append(id)

func finish_objective(e:Dictionary)->void:
	var rank:String=e["rank"]
	if rank=="guardian" or rank=="boss":
		objective_dead=true
		if not completed_chapters.has(floor_index):completed_chapters.append(floor_index)
		message=story["chapters"][floor_index-1]["after"] if not story.is_empty() else "Le gardien tombe. La sortie est ouverte."
		if rank=="boss":
			for other in enemies:
				if bool(other["summoned"]):other["hp"]=0.0
			warnings.clear()
			# Hostile projectiles are discarded by the tick loop after the boss dies.
			message="La cloche se tait. Le legs attend."

func roll_rarity(rank:String)->int:
	var weights:=Design.rarity_weights(rank,float(gear.get("mf",0))+(25 if vow else 0)+(20 if mutator=="blood_moon" else 0)+challenge_tier*float(expansion_data["endgame"]["magicFindPerTier"]),design)
	var value:=rng.randf()
	for i in range(weights.size()):
		value-=weights[i]
		if value<0:return i
	return weights.size()-1

func player_damage(raw:float,kind:String,source:int=-1)->void:
	if immunity>0 or outcome!="play":return
	var protection:float=armor+buff_value("armor")
	var before:float=hp
	hp=maxf(0,hp-Combat.mitigate(Design.vow_damage(raw,vow,design),kind,protection,float(gear.get("res",{}).get(kind,0)),balance))
	run_damage+=before-hp
	var attacker:=enemy_by_id(source)
	if not attacker.is_empty() and kind=="physical":
		var reflected:float=float(gear.get("thorns",0))
		if int(ranks.get("ashen_riposte",0))>0 and rng.randf()<0.2:reflected+=(before-hp)*0.5
		if reflected>0 and hp>0:hit_enemy(attacker,reflected,"physical",false)
	if hp<=0:
		deaths+=1
		outcome="dead"
		message="Le caveau te reprend. F : recommencer l’étage."

func melee(direction:Vector2,reach:float,arc:float,scale:float,basic:bool)->void:
	var rewarded:bool=false
	var rear_hit:bool=false
	for e in enemies:
		if float(e["hp"])<=0:continue
		var ep:Vector2=e["pos"]
		var delta:=ep-pos
		if delta.length()>reach or not clear_line(pos,ep):continue
		if delta.length()>0.01 and direction.dot(delta.normalized())<cos(deg_to_rad(arc/2)):continue
		var rear:bool=Vector2(e["facing"]).dot(ep.direction_to(pos))< -0.25
		var trait_mult:float=1.2 if basic and class_id=="nightwire" and rear else 1.0
		var raw:float=(rng.randf_range(float(gear.get("dmin",2)),float(gear.get("dmax",4)))+float(gear.get("flat",{}).get("physical",0)))*scale*trait_mult*specialization_multiplier("physical","arc")
		if hit_enemy(e,raw,"physical"):
			rewarded=true
			rear_hit=rear_hit or rear
			if basic:
				for kind in gear.get("flat",{}):
					if kind!="physical":hit_enemy(e,float(gear["flat"][kind]),kind,false)
				if rear and gear.get("uniques",[]).has("hem_thread"):apply_effect(e,{"id":"bleed","dps":4},3.0)
				if gear.get("uniques",[]).has("ashen_bell"):
					bell_hits+=1
					if bell_hits%4==0:
						for other in enemies:
							if other!=e and pos.distance_to(other["pos"])<=2.4:hit_enemy(other,raw*0.6,"physical",false)
	if basic:
		var reward:=Design.basic_reward(class_id,rewarded,rear_hit,design)
		stamina=minf(100,stamina+float(reward["stamina"]))
		mana=minf(max_mana,mana+float(reward["mana"]))

func skill_def(primary:bool)->Dictionary:
	return Catalog.by_id(catalog["skills"],selected_skills[0 if primary else 1])

func learn(id:String)->bool:
	var s:=Catalog.by_id(catalog["skills"],id)
	if s.is_empty() or s["classId"]!=class_id or level<int(s["unlock"]) or skill_points<=0 or int(ranks.get(id,0))>=int(s["maxRank"]):return false
	ranks[id]=int(ranks.get(id,0))+1
	skill_points-=1
	return true

func assign_skill(id:String,slot:int)->bool:
	var s:=Catalog.by_id(catalog["skills"],id)
	if slot<0 or slot>1 or s.is_empty() or s["classId"]!=class_id or s["passive"]!="" or int(ranks.get(id,0))<=0:return false
	if selected_skills[1-slot]==id:return false
	selected_skills[slot]=id
	return true

func buff_value(key:String)->float:
	var sum:float=0
	for b in buffs.values():sum+=float(b.get(key,0))
	return sum

func enemy_effect(e:Dictionary,key:String)->float:
	var sum:float=0
	for effect in e.get("effects",{}).values():
		if key=="slow":sum=maxf(sum,float(effect.get(key,0)))
		else:sum+=float(effect.get(key,0))
	return sum

func apply_effect(e:Dictionary,status:Variant,duration:float=3.0)->void:
	if not status is Dictionary or float(e["hp"])<=0:return
	var effect:Dictionary=status.duplicate(true)
	effect["left"]=duration
	if not e.has("effects"):e["effects"]={}
	if e["effects"].has(effect["id"]):
		var old:Dictionary=e["effects"][effect["id"]]
		for key in ["left","dps","slow","taken"]:effect[key]=maxf(float(old.get(key,0)),float(effect.get(key,0)))
	e["effects"][effect["id"]]=effect
	if float(effect.get("stun",0))>0 or float(effect.get("fear",0))>0:
		for i in range(warnings.size()-1,-1,-1):
			if int(warnings[i]["source"])==int(e["id"]):warnings.remove_at(i)

func skill_hit(e:Dictionary,s:Dictionary,raw:float,kind:String)->bool:
	if float(e["hp"])<=0:return false
	if s["execute"] and float(e["hp"])/float(e["max_hp"])<0.3:raw*=1.8
	var ep:Vector2=e["pos"]
	var rear:bool=Vector2(e["facing"]).dot(ep.direction_to(pos))< -0.25
	if s["backstab"] and rear:raw*=1.6
	if s["id"]=="lector_erase" and enemy_effect(e,"taken")>0:raw+=20
	var hits:int=1
	if s["isolated"]:
		var near:int=0
		for other in enemies:
			if float(other["hp"])>0 and pos.distance_to(other["pos"])<=4:near+=1
		if near==1:hits=3;raw*=0.4
	var success:bool=false
	for i in range(hits):
		if float(e["hp"])<=0:break
		if hit_enemy(e,raw,kind,s["delivery"]!="zone"):success=true
	if success:
		var duration:float=5
		var effect:Variant=s["status"]
		if effect is Dictionary:
			effect=effect.duplicate(true)
			var rank:int=int(ranks.get(s["id"],1))
			effect["dps"]=float(effect.get("dps",0))*(1.0+0.15*(rank-1))
			duration=2 if effect["id"]=="burn" else 6 if effect["id"]=="mark" else 3 if effect["id"]=="snare" or float(effect["dps"])>0 else 5
			if float(effect.get("stun",0))>0:duration=float(effect["stun"])
			if float(effect.get("fear",0))>0:duration=float(effect["fear"])
		apply_effect(e,effect,duration)
		if rear and s["id"]=="night_cut" and gear.get("uniques",[]).has("hem_thread"):apply_effect(e,{"id":"bleed","dps":4})
	return success

func cast(primary:bool,aim:Vector2)->void:
	if outcome!="play" or dodge_timer>0 or windup>0:return
	var s:=skill_def(primary)
	var id:String=s["id"]
	if float(skill_cds.get(id,0))>0:return
	if not s["tags"].is_empty() and not s["tags"].any(func(tag:String)->bool:return gear.get("tags",[]).has(tag)):return
	if mana<float(s["mana"]) or stamina<float(s["stamina"]):return
	if s["delivery"]=="projectile" and projectiles.size()+int(s["count"])>32:return
	if s["delivery"]=="zone" and zones.size()>=12:return
	var direction:=pos.direction_to(aim)
	if direction.length()<0.01:direction=facing
	var location:=pos+direction*minf(pos.distance_to(aim),float(s["range"]))
	if s["delivery"]=="zone" and (not valid_position(location,0.0) or not clear_line(pos,location)):return
	if s["consumePotion"] and (potions[0]<=0 and potions[1]<=0 or potion_cd>0):return
	mana-=float(s["mana"]);stamina-=float(s["stamina"])
	if float(s["stamina"])>0:regen_pause=float(rules["player"]["stamina_pause"])
	var rank:int=int(ranks.get(id,1))
	skill_cds[id]=float(s["cooldown"])*(1.0-0.04*(rank-1))
	var scale:float=1+0.12*(rank-1)
	var raw:float=float(s["weaponScale"])*(float(gear.get("damage",3))+float(gear.get("flat",{}).get("physical",0)))*scale
	var kind:String="physical"
	if s["flat"] is Dictionary:
		kind=s["flat"]["type"]
		raw+=rng.randf_range(float(s["flat"]["min"]),float(s["flat"]["max"]))*(1.0+0.15*(rank-1))+float(gear.get("flat",{}).get(kind,0))
	if kind=="fire":raw*=1.0+float(gear.get("firePct",0))
	raw*=specialization_multiplier(kind,String(s["delivery"]))
	stealth_timer=0
	match s["delivery"]:
		"self":
			if id=="ashen_break":shred=true
			if s["buff"] is Dictionary:
				var b:Dictionary=s["buff"].duplicate()
				b["left"]=(8.0 if id=="ashen_posture" else 6.0)+rank-1
				buffs[id]=b
			if float(s["stealth"])>0:stealth_timer=float(s["stealth"])
			if s["consumePotion"]:
				var index:int=0 if potions[0]>0 else 1
				potion(index)
				if index==0:hp=minf(max_hp,hp+45)
				else:mana=minf(max_mana,mana+30)
		"arc","nova":
			for e in enemies:
				var ep:Vector2=e["pos"]
				var delta:=ep-pos
				var reach:float=float(s["range"]) if s["delivery"]=="arc" else float(s["radius"])
				if delta.length()>reach or not clear_line(pos,ep):continue
				if s["delivery"]=="arc" and delta.length()>0.01 and direction.dot(delta.normalized())<cos(deg_to_rad(float(s["arc"])/2)):continue
				skill_hit(e,s,raw,kind)
		"zone":
			if zones.size()<12:zones.append({"pos":location,"radius":s["radius"],"damage":raw,"delay":s["delay"],"life":float(s["delay"])+float(s["lifetime"]),"tick":0.0,"period":s["tick"],"skill":s,"type":kind})
		"projectile":
			var count:int=int(s["count"])
			for i in range(count):
				if projectiles.size()>=32:break
				var spread:float=float(s["spread"])
				var angle:float=deg_to_rad((float(i)-float(count-1)/2.0)*spread)
				launch(pos,direction.rotated(angle),float(s["speed"]),maxf(float(s["range"]),float(s["speed"])*float(s["lifetime"])),raw,kind,true)
				projectiles.back()["skill"]=s
				projectiles.back()["pierce"]=int(s["pierce"])+(1 if id=="lector_bolt" and gear.get("uniques",[]).has("unwritten_page") else 0)
				projectiles.back()["hits"]=[]
				projectiles.back()["split"]=id=="lector_bolt" and gear.get("uniques",[]).has("unwritten_page")
	primary_cd=float(skill_cds.get(selected_skills[0],0));secondary_cd=float(skill_cds.get(selected_skills[1],0))

func launch(at:Vector2,direction:Vector2,speed:float,distance:float,raw:float,kind:String,friendly:bool,bleed:float=0)->void:
	if projectiles.size()>=32:return
	projectiles.append({"pos":at,"direction":direction,"speed":speed,"left":distance,"damage":raw,"type":kind,"friendly":friendly,"bleed":bleed})

func announce(e:Dictionary,at:Vector2,shape:String,direction:Vector2,radius:float,delay:float,damage_scale:float=1.0,override_type:String="")->void:
	if warnings.size()>=24:return
	var def:Dictionary=rules["enemies"][e["kind"]]
	warnings.append({"source":int(e["id"]),"pos":at,"shape":shape,"direction":direction,"radius":radius,"delay":delay,"left":delay,"damage":float(e["damage"])*damage_scale,"type":override_type if override_type!="" else def["type"]})

func ai(e:Dictionary,dt:float)->void:
	if float(e["hp"])<=0:return
	for id in e.get("effects",{}).keys():
		var effect:Dictionary=e["effects"][id]
		var active:float=minf(dt,float(effect["left"]))
		effect["left"]=float(effect["left"])-dt
		e["hp"]=maxf(0,float(e["hp"])-float(effect.get("dps",0))*active)
		if float(effect["left"])<=0:e["effects"].erase(id)
		if float(e["hp"])<=0:kill_enemy(e);return
	if enemy_effect(e,"stun")>0:return
	if float(e["bleed_time"])>0:
		e["bleed_time"]=maxf(0,float(e["bleed_time"])-dt)
		e["hp"]=maxf(0,float(e["hp"])-float(e["bleed"])*dt)
		if float(e["hp"])<=0:kill_enemy(e);return
	var ep:Vector2=e["pos"]
	var def:Dictionary=rules["enemies"][e["kind"]]
	var dist:float=ep.distance_to(pos)
	e["cd"]=maxf(0,float(e["cd"])-dt)
	e["recover"]=maxf(0,float(e["recover"])-dt)
	if e["rank"]=="boss":
		var boss_center:=center(plan["boss"])
		if pos.distance_to(boss_center)>9:
			if boss_engaged:
				boss_engaged=false
				for i in range(warnings.size()-1,-1,-1):
					if int(warnings[i]["source"])==int(e["id"]):warnings.remove_at(i)
				e["pos"]=boss_center
			return
		boss_engaged=true
		boss_recovery=maxf(0,boss_recovery-dt)
		boss_patterns(e,dt)
		if boss_recovery>0:return
	if dist>10 or float(e["recover"])>0 or stealth_timer>0:return
	if enemy_effect(e,"fear")>0:
		e["pos"]=slide(ep,-ep.direction_to(pos)*float(def["speed"])*dt,0.2);return
	e["facing"]=ep.direction_to(pos)
	if e["kind"] in ["ash_cultist","brine_oracle"] and dist<2.8 and float(e["cd"])>0:
		e["pos"]=slide(ep,-ep.direction_to(pos)*float(def["speed"])*dt,0.2);return
	if dist<=float(def["range"]) and clear_line(ep,pos):
		if float(e["cd"])<=0 and warnings.size()<8:
			var shape:String="projectile" if e["kind"] in ["ash_cultist","brine_oracle"] else "line" if e["kind"]=="grave_brute" else "circle"
			var delay:float=maxf(0.24,float(def["windup"])*(0.85 if e.get("affix","")=="swift" else 1.15 if e.get("affix","")=="brutal" else 1.0))
			announce(e,ep,shape,ep.direction_to(pos),float(def["radius"]),delay)
			e["cd"]=delay+float(def["recovery"])
			e["recover"]=delay+float(def["recovery"])*0.45
		return
	if dist>9 or ep.distance_to(e["home"])>14:
		if e["rank"]!="boss":
			var home:Vector2=e["home"]
			if ep.distance_to(home)>0.2 and clear_line(ep,home):e["pos"]=slide(ep,ep.direction_to(home)*float(def["speed"])*dt,0.2)
			return
	var direction:=ep.direction_to(pos)
	if e["kind"] in ["crypt_bat","name_eater","ink_wraith"] and dist>2.0 and clear_line(ep,pos):direction=direction.rotated(0.45 if int(e["id"])%2==0 else -0.45)
	if not clear_line(ep,pos):
		e["path_cd"]=float(e["path_cd"])-dt
		if float(e["path_cd"])<=0:
			e["route"]=Dungeon.astar(tiles,tile_of(ep),tile_of(pos))
			e["path_cd"]=0.4
		var path:Array=e["route"]
		while not path.is_empty() and ep.distance_to(center(path[0]))<0.18:path.pop_front()
		if path.is_empty():return
		direction=ep.direction_to(center(path[0]))
	var separation:=Vector2.ZERO
	for other in enemies:
		if other==e or float(other["hp"])<=0:continue
		var delta:=ep-Vector2(other["pos"])
		if delta.length()>0.01 and delta.length()<0.8:separation+=delta.normalized()*(0.8-delta.length())
	direction=(direction+separation).limit_length()
	var destination:=slide(ep,direction*float(def["speed"])*dt*(1.35 if e.get("affix","")=="swift" else 0.9 if e.get("affix","")=="brutal" else 1.0)*(1.0-clampf(enemy_effect(e,"slow"),0,0.8)),0.2)
	if e["rank"]!="boss" or destination.distance_to(center(plan["boss"]))<=8.5:e["pos"]=destination

func boss_patterns(e:Dictionary,dt:float)->void:
	var ratio:float=float(e["hp"])/float(e["max_hp"])
	bell_timer-=dt
	if bell_timer<=0:
		bell_timer=2.0 if ratio<0.7 else 2.4
		if e["kind"]=="tide_warden":
			announce(e,e["pos"],"line",Vector2(e["pos"]).direction_to(pos),1.4,0.7)
		elif e["kind"]=="iron_archivist":
			bell_timer=4.0 if ratio<0.35 else 4.5
			boss_recovery=2.2
			if ratio<0.65 and rng.randf()<0.5:announce(e,pos,"circle",Vector2.ZERO,1.8,1.0,0.85,"cold")
			else:announce(e,e["pos"],"line",Vector2(e["pos"]).direction_to(pos),1.5,1.0,0.9,"cold")
		elif e["kind"]=="hollow_regent":
			# One readable special followed by a punish window; no concurrent ordinary attack.
			bell_timer=3.6 if ratio<0.35 else 4.0
			boss_recovery=2.0
			for i in range(warnings.size()-1,-1,-1):
				if int(warnings[i]["source"])==int(e["id"]):warnings.remove_at(i)
			if ratio<0.7 and rng.randf()<0.5:
				announce(e,e["pos"],"line",Vector2(e["pos"]).direction_to(pos),1.4,0.9,0.9,"shadow")
			else:announce(e,pos,"circle",Vector2.ZERO,1.65,0.9,0.8,"shadow")
		else:
			bell_timer=2.8 if ratio<0.7 else 3.2
			boss_recovery=1.35
			announce(e,pos,"circle",Vector2.ZERO,1.6,0.75)
	if ratio<0.7:
		spike_timer-=dt
		if spike_timer<=0 and boss_recovery<=0:
			spike_timer=7.5 if e["kind"]=="hollow_regent" else 5.0
			for i in range(2 if e["kind"]=="hollow_regent" else 3):
				var location:=pos+Vector2(rng.randf_range(-3,3),rng.randf_range(-3,3))
				if valid_position(location,0.0):announce(e,location,"circle",Vector2.ZERO,1.0,0.7 if e["kind"]=="hollow_regent" else 0.45,0.7 if e["kind"]=="hollow_regent" else 1.0,"shadow" if e["kind"]=="hollow_regent" else "")
	if ratio<0.35:
		summon_timer-=dt
		if summon_timer<=0 and boss_recovery<=0:
			summon_timer=12 if e["kind"]=="hollow_regent" else 8
			var alive:int=0
			for other in enemies:
				if bool(other["summoned"]) and float(other["hp"])>0:alive+=1
			for i in range(mini(1,2-alive) if e["kind"]=="hollow_regent" else mini(2,4-alive)):
				var location:Vector2=Vector2(e["pos"])+Vector2(1.5 if i==0 else -1.5,0)
				if valid_position(location):spawn_enemy("bone_thrall","normal",location,true)

func tick(dt:float,wish:Vector2,aim:Vector2,basic:bool,primary:bool,secondary:bool,dodge:bool)->void:
	if outcome!="play":return
	seconds+=dt
	if primary:primary_buffer=0.15;input_aim=aim
	if secondary:secondary_buffer=0.15;input_aim=aim
	if dodge:dodge_buffer=0.12
	if basic:attack_buffer=0.12
	var p:Dictionary=rules["player"]
	attack_cd=maxf(0,attack_cd-dt)
	for id in skill_cds.keys():skill_cds[id]=maxf(0,float(skill_cds[id])-dt)
	primary_cd=float(skill_cds.get(selected_skills[0],0))
	secondary_cd=float(skill_cds.get(selected_skills[1],0))
	for id in buffs.keys():
		buffs[id]["left"]-=dt
		if float(buffs[id]["left"])<=0:buffs.erase(id)
	stealth_timer=maxf(0,stealth_timer-dt)
	shrine_bonus=maxf(0,shrine_bonus-dt)
	shrine_slow=maxf(0,shrine_slow-dt)
	buff_timer=maxf(0,buff_timer-dt)
	dodge_timer=maxf(0,dodge_timer-dt)
	immunity=maxf(0,immunity-dt)
	regen_pause=maxf(0,regen_pause-dt)
	potion_cd=maxf(0,potion_cd-dt)
	if regen_pause<=0:stamina=minf(100,stamina+float(p["stamina_regen"])*dt)
	if mutator!="silence":mana=minf(max_mana,mana+(1.2+float(gear.get("attrs",{}).get("nrg",10))*0.08)*dt)
	hp=minf(max_hp,hp+0.5*dt)
	var direction:=move_direction(wish)
	if dodge_buffer>0 and dodge_timer<=0 and stamina>=float(p["dodge_cost"]):
		dodge_dir=direction if direction.length()>0.01 else facing
		dodge_timer=float(p["dodge_recovery"])
		immunity=float(p["immunity"])
		stamina-=float(p["dodge_cost"])
		run_dodges+=1
		dodge_buffer=0
		regen_pause=float(p["stamina_pause"])
		windup=0
	var moving_dodge:bool=dodge_timer>float(p["dodge_recovery"])-float(p["dodge_duration"])
	if moving_dodge:direction=dodge_dir
	if direction.length()>0.01:facing=direction.normalized()
	pos=slide(pos,direction*move_speed*(1.0+buff_value("move"))*(0.9 if shrine_slow>0 else 1.0)*(float(p["dodge_speed"]) if moving_dodge else 1.0)*dt)
	reveal_nearby()
	if windup>0:
		windup-=dt
		if windup<=0:melee(attack_dir,float(gear.get("range",1.9))+0.3,50,1,true)
	var target:=enemy_by_id(target_id)
	var auto:bool=not target.is_empty() and pos.distance_to(target["pos"])<=float(gear.get("range",1.4))
	if (attack_buffer>0 or auto) and attack_cd<=0 and dodge_timer<=0 and primary_buffer<=0 and secondary_buffer<=0:
		attack_dir=pos.direction_to(target["pos"] if auto else aim)
		if attack_dir.length()<0.01:attack_dir=facing
		stealth_timer=0
		attack_cd=1.0/maxf(0.1,float(gear.get("aps",1.0))*(1.0+float(gear.get("ias",0))+buff_value("as")))
		windup=attack_cd*0.55
		attack_buffer=0
	if primary_buffer>0:
		cast(true,input_aim)
		if float(skill_cds.get(selected_skills[0],0))>0:primary_buffer=0
	if secondary_buffer>0:
		cast(false,input_aim)
		if float(skill_cds.get(selected_skills[1],0))>0:secondary_buffer=0
	primary_buffer=maxf(0,primary_buffer-dt);secondary_buffer=maxf(0,secondary_buffer-dt)
	dodge_buffer=maxf(0,dodge_buffer-dt);attack_buffer=maxf(0,attack_buffer-dt)
	for e in enemies.duplicate():ai(e,dt)
	for i in range(warnings.size()-1,-1,-1):
		if i>=warnings.size():continue
		var warning:Dictionary=warnings[i]
		warning["left"]=float(warning["left"])-dt
		if float(warning["left"])>0:continue
		warnings.remove_at(i)
		if not bool(warning.get("allow_dead",false)) and enemy_by_id(int(warning["source"])).is_empty():continue
		var at:Vector2=warning["pos"]
		var dir:Vector2=warning["direction"]
		if warning["shape"]=="projectile":
			if projectiles.size()<32:
				launch(at,dir,9,12,float(warning["damage"]),String(warning["type"]),false)
				projectiles.back()["source"]=warning["source"]
		elif warning["shape"]=="line":
			var relative:=pos-at
			var along:float=relative.dot(dir)
			if along>=0 and along<=4 and absf(relative.cross(dir))<=0.6 and clear_line(at,pos):player_damage(float(warning["damage"]),String(warning["type"]),int(warning["source"]))
		elif at.distance_to(pos)<=float(warning["radius"]) and clear_line(at,pos):player_damage(float(warning["damage"]),String(warning["type"]),int(warning["source"]))
	if outcome!="play":return
	for i in range(projectiles.size()-1,-1,-1):
		var shot:Dictionary=projectiles[i]
		var travel:float=minf(float(shot["left"]),float(shot["speed"])*dt)
		var count:int=maxi(1,ceili(travel/0.18))
		var remove:bool=not bool(shot["friendly"]) and is_boss_floor() and objective_dead
		for step in range(count):
			if remove:break
			var at:Vector2=Vector2(shot["pos"])+Vector2(shot["direction"])*(travel/float(count))
			shot["pos"]=at
			if not valid_position(at,0.0):remove=true;break
			if bool(shot["friendly"]):
				for e in enemies:
					if float(e["hp"])>0 and at.distance_to(e["pos"])<0.6 and not shot.get("hits",[]).has(e["id"]):
						if shot.has("skill"):
							var hit:bool=skill_hit(e,shot["skill"],float(shot["damage"]),String(shot["type"]))
							shot["hits"].append(e["id"])
							if hit and bool(shot.get("split",false)) and projectiles.size()<32:
								shot["split"]=false
								var branch:Dictionary=shot.duplicate(true)
								branch["direction"]=Vector2(shot["direction"]).rotated(deg_to_rad(18.0));branch["damage"]=float(shot["damage"])*0.5;branch["left"]=11.2;branch["speed"]=14.0
								projectiles.append(branch)
							shot["pierce"]-=1
							remove=int(shot["pierce"])<0
						else:
							hit_enemy(e,float(shot["damage"]),String(shot["type"]),true,float(shot["bleed"]))
							remove=true
						break
			elif at.distance_to(pos)<0.55:
				player_damage(float(shot["damage"]),String(shot["type"]),int(shot.get("source",-1)))
				remove=true
		shot["left"]=float(shot["left"])-travel
		if remove or float(shot["left"])<=0:projectiles.remove_at(i)
		if outcome!="play":return
	for i in range(zones.size()-1,-1,-1):
		var zone:Dictionary=zones[i]
		zone["life"]=float(zone["life"])-dt
		zone["delay"]=float(zone["delay"])-dt
		if float(zone["life"])<=0:zones.remove_at(i);continue
		if float(zone["delay"])>0:continue
		if not bool(zone.get("pulled",false)) and zone.has("skill") and float(zone["skill"]["pull"])>0:
			zone["pulled"]=true
			for e in enemies:
				var ep:Vector2=e["pos"];var center_point:Vector2=zone["pos"]
				if float(e["hp"])>0 and e["rank"]!="boss" and ep.distance_to(center_point)<=float(zone["radius"]):
					e["pos"]=slide(ep,ep.direction_to(center_point)*minf(ep.distance_to(center_point),float(zone["skill"]["pull"])),0.2)
		zone["tick"]=float(zone["tick"])-dt
		if float(zone["tick"])<=0:
			zone["tick"]=float(zone.get("period",0.5))
			for e in enemies:
				if float(e["hp"])>0 and Vector2(zone["pos"]).distance_to(e["pos"])<=float(zone["radius"]) and clear_line(zone["pos"],e["pos"]):
					if zone.has("skill"):
						skill_hit(e,zone["skill"],float(zone["damage"]),String(zone["type"]))
					else:hit_enemy(e,float(zone["damage"]),"fire",false)
	collect_nearby()

func collect_nearby()->void:
	for i in range(drops.size()-1,-1,-1):
		var drop:Dictionary=drops[i]
		if pos.distance_to(drop["pos"])>0.85:continue
		if int(drop["gold"])>0:gold+=int(drop["gold"])
		elif inventory.size()<int(rules["loot"]["inventory_cap"]):
			inventory.append(drop.get("item",{"name":drop["name"],"rarity":drop["rarity"],"power":drop["power"]}))
			message="Trouvé : %s"%drop["name"]
		else:continue
		drops.remove_at(i)

func reveal_nearby()->void:
	var t:=tile_of(pos)
	if t==last_revealed:return
	last_revealed=t
	for y in range(t.y-4,t.y+5):
		for x in range(t.x-4,t.x+5):
			var p:=Vector2i(x,y)
			if Dungeon.walkable(tiles,p) and clear_line(pos,center(p)):discovered[str(Dungeon.index(p))]=true

func allocate_attribute(key:String)->bool:
	if attribute_points<=0 or key not in ["str","dex","int","vit","nrg"]:return false
	allocated[key]=int(allocated.get(key,0))+1
	attribute_points-=1
	refresh_gear()
	return true

func spend_gold(cost:int)->bool:
	if cost<0 or gold+protected_gold<cost:return false
	var carried:int=mini(gold,cost)
	gold-=carried;protected_gold-=cost-carried
	return true

func buy_potion(index:int)->bool:
	if index<0 or index>1 or outcome!="play" or pos.distance_to(center(plan["start"]))>2.5 or potions[index]>=20 or not spend_gold(12+floor_index*3):return false
	potions[index]+=1
	return true

func sell_item(index:int)->bool:
	if index<0 or index>=inventory.size() or pos.distance_to(center(plan["start"]))>2.5:return false
	var it:Dictionary=inventory[index]
	if not Catalog.valid_item(catalog,it) or int(it["rarity"])==4:return false
	gold+=int(it.get("ilvl",1))*[2,6,16,40][int(it["rarity"])]
	inventory.remove_at(index)
	return true

func stash_item(index:int)->bool:
	if not at_forge() or index<0 or index>=inventory.size() or stash.size()>=60:return false
	stash.append(inventory[index]);inventory.remove_at(index)
	return true

func retrieve_item(index:int)->bool:
	if not at_forge() or index<0 or index>=stash.size() or inventory.size()>=40:return false
	inventory.append(stash[index]);stash.remove_at(index)
	return true

func reset_talents()->bool:
	if pos.distance_to(center(plan["start"]))>2.5 or not spend_gold(0 if level<=4 else 30*level):return false
	var points:int=skill_points
	for v in ranks.values():points+=int(v)
	selected_skills=catalog["starter"][class_id].duplicate()
	ranks.clear()
	for id in selected_skills:ranks[id]=1
	skill_points=maxi(0,points-2)
	specialization="";refresh_gear()
	return true

func specialization_def()->Dictionary:
	return Catalog.by_id(crafting["specializations"],specialization)

func specialization_multiplier(kind:String,delivery:String)->float:
	var definition:=specialization_def()
	if definition.is_empty():return 1.0
	var condition:String=definition["condition"]
	return 1.0+float(definition["damage"]) if condition=="" or condition==kind or condition==delivery else 1.0

func at_forge()->bool:
	return outcome=="play" and pos.distance_to(center(plan["start"]))<=2.5

func choose_specialization(id:String)->bool:
	var s:=Catalog.by_id(crafting["specializations"],id)
	if not at_forge() or s.is_empty() or s["classId"]!=class_id or level<int(s["unlock"]) or specialization==id:return false
	var invested:int=0
	for skill in catalog["skills"]:
		if skill["classId"]==class_id and skill["tree"]==s["tree"]:invested+=int(ranks.get(skill["id"],0))
	if invested<3 or not spend_gold(int(s["price"])):return false
	specialization=id;refresh_gear()
	message="Voie choisie : "+str(s["name"])
	return true

func salvage(index:int)->bool:
	if not at_forge() or index<0 or index>=inventory.size():return false
	var it:Dictionary=inventory[index]
	if not Catalog.valid_item(catalog,it) or int(it["rarity"])==4:return false
	essence+=int(crafting["salvage"][int(it["rarity"])])
	inventory.remove_at(index)
	return true

func forge_item(index:int,operation:String,affix_index:int=0)->bool:
	if not at_forge() or index<0 or index>=inventory.size() or operation not in ["enchant","promote"]:return false
	var recipe:Dictionary=crafting[operation]
	if essence<int(recipe["essence"]) or gold+protected_gold<int(recipe["gold"]):return false
	var result:=Catalog.promote(catalog,rng,inventory[index]) if operation=="promote" else Catalog.enchant(catalog,rng,inventory[index],affix_index)
	if result.is_empty() or not Catalog.valid_item(catalog,result):return false
	if not spend_gold(int(recipe["gold"])):return false
	essence-=int(recipe["essence"])
	inventory[index]=result
	message="La forge a changé le legs."
	return true

func inscribe_item(index:int,id:String)->bool:
	if not at_forge() or level<Relics.MIN_LEVEL or index<0 or index>=inventory.size() or essence<Relics.ESSENCE or gold+protected_gold<Relics.GOLD:return false
	var item:Dictionary=inventory[index]
	if not Catalog.valid_item(catalog,item):return false
	var result:=Relics.inscribe(item,Catalog.by_id(catalog["bases"],item["baseId"]),id)
	if result.is_empty() or not Catalog.valid_item(catalog,result) or not spend_gold(Relics.GOLD):return false
	essence-=Relics.ESSENCE
	inventory[index]=result
	message="Sceau inscrit : "+str(Relics.SETS[id]["name"])
	return true

func choose_contract(id:String)->bool:
	if not at_forge() or contract_id!="" or contract_claimed or floor_kills>0 or not CONTRACTS.has(id):return false
	contract_id=id
	message="Contrat : "+str(CONTRACTS[id]["description"])
	return true

func contract_progress()->int:
	match contract_id:
		"cartographer":return discovered.size()
		"hunter":
			var count:int=0
			for key in rewarded:
				if str(key).begins_with(str(floor_index)+":"):count+=1
			return count
		"pilgrim":return 1 if shrine_used and objective_dead else 0
	return 0

func claim_contract()->bool:
	if outcome!="play" or not objective_dead or contract_claimed or not CONTRACTS.has(contract_id) or contract_progress()<int(CONTRACTS[contract_id]["target"]):return false
	contract_claimed=true
	essence+=int(CONTRACTS[contract_id]["reward"])
	message="Contrat accompli : essence reçue."
	return true

func refresh_gear()->void:
	var c:Dictionary=classes[class_id].duplicate(true)
	for key in allocated:c["attrs"][key]+=int(allocated[key])
	gear=Catalog.derive(catalog,c,equipment)
	var attrs:Dictionary=gear["attrs"]
	max_hp=float(c["base_hp"])+float(attrs["vit"])*float(c["hp_per_vit"])+float(gear["hp"])+(level-1)*5
	max_mana=float(c["base_mana"])+float(attrs["nrg"])*float(c["mana_per_nrg"])+float(gear["mana"])+(level-1)*2
	attack_rating=float(c["base_ar"])+float(attrs["dex"])*2+(level-1)*2
	armor=float(gear["armor"])+float(specialization_def().get("armor",0))
	gear["ias"]+=float(specialization_def().get("ias",0))
	move_speed=clampf(float(c["move"])*(1.0+float(gear["move"])),2.0,7.5)
	hp=minf(hp,max_hp);mana=minf(mana,max_mana)
	weapon_name=str(equipment.get("weapon",{}).get("name","Mains nues"))
	weapon_power=maxf(1.0,float(gear["damage"])/float(rules["player"]["weapon_damage"][class_id]))

func equip_item(index:int,slot:String="")->bool:
	if index<0 or index>=inventory.size():return false
	var item:Dictionary=inventory[index]
	if not Catalog.valid_item(catalog,item):return false
	var b:=Catalog.by_id(catalog["bases"],item["baseId"])
	if slot=="":slot=str(b["slot"]) if b["slot"]!="ring" else ("ring1" if not equipment.has("ring1") else "ring2")
	if not Catalog.SLOTS.has(slot) or (b["slot"]!=slot and not (b["slot"]=="ring" and slot in ["ring1","ring2"])):return false
	var proposed:Dictionary=equipment.duplicate()
	proposed[slot]=item
	var c:Dictionary=classes[class_id].duplicate(true)
	for key in allocated:c["attrs"][key]+=int(allocated[key])
	var stats:=Catalog.derive(catalog,c,proposed)
	if not stats["active"].has(slot):return false
	inventory.remove_at(index)
	if equipment.has(slot):inventory.append(equipment[slot])
	equipment=proposed
	refresh_gear()
	return true

func item_score(item:Dictionary)->float:
	if not Catalog.valid_item(catalog,item):return -1
	var b:=Catalog.by_id(catalog["bases"],item["baseId"])
	var value:float=float(b["armor"])+float(b["mana"])*0.4+float(item["rarity"])*3+float(item["affixes"].size())*2
	if b["dmg"] is Array:value+=float(b["dmg"][0])+float(b["dmg"][1])
	return value

func equip_best()->void:
	var best:int=-1
	var best_slot:String=""
	var gain:float=0
	for i in range(inventory.size()):
		var it:Dictionary=inventory[i]
		if not Catalog.valid_item(catalog,it):continue
		var b:=Catalog.by_id(catalog["bases"],it["baseId"])
		var slot:String=b["slot"] if b["slot"]!="ring" else "ring1" if item_score(equipment.get("ring1",{}))<=item_score(equipment.get("ring2",{})) else "ring2"
		if slot=="weapon":
			var compatible:bool=true
			for id in selected_skills:
				var skill:=Catalog.by_id(catalog["skills"],id)
				if not skill["tags"].is_empty() and not skill["tags"].any(func(tag:String)->bool:return b["tags"].has(tag)):compatible=false
			if not compatible:continue
		var delta:float=item_score(it)-item_score(equipment.get(slot,{}))
		if delta>gain:
			var proposed:Dictionary=equipment.duplicate()
			proposed[slot]=it
			var c:Dictionary=classes[class_id].duplicate(true)
			for key in allocated:c["attrs"][key]+=int(allocated[key])
			if Catalog.derive(catalog,c,proposed)["active"].has(slot):gain=delta;best=i;best_slot=slot
	if best>=0:equip_item(best,best_slot)

func upgrade(primary:bool)->void:
	if learn(selected_skills[0 if primary else 1]):
		primary_rank=int(ranks.get(selected_skills[0],1));secondary_rank=int(ranks.get(selected_skills[1],1))

func use_shrine()->bool:
	if shrine_used or shrine_kind=="" or outcome!="play" or pos.distance_to(shrine_pos)>1.8:return false
	match shrine_kind:
		"blood":
			hp=maxf(1.0,hp*0.8);shrine_bonus=60
		"thirst":
			if mana<30:return false
			mana-=30;hp=max_hp
		"name":
			shrine_slow=45
			for i in range(tiles.size()):
				if tiles[i]==1:discovered[str(i)]=true
		"ash":
			var sacrifices:Array[int]=[]
			for i in range(inventory.size()):
				if int(inventory[i]["rarity"])==1 and Catalog.valid_item(catalog,inventory[i]):sacrifices.append(i)
			var targets:Array[String]=[]
			for slot in equipment:
				if int(equipment[slot]["rarity"])==0:targets.append(slot)
			if sacrifices.is_empty() or targets.is_empty():return false
			var target:String=targets[rng.randi_range(0,targets.size()-1)]
			inventory.remove_at(sacrifices[rng.randi_range(0,sacrifices.size()-1)])
			var rolled:=Catalog.make_item(catalog,rng,1,int(equipment[target]["ilvl"]))
			equipment[target]["rarity"]=1
			equipment[target]["affixes"]=[rolled["affixes"][0]]
			refresh_gear()
	shrine_used=true
	message="Sanctuaire : "+shrine_kind
	return true

func potion(index:int)->void:
	if outcome!="play" or potion_cd>0 or index<0 or index>1 or potions[index]<=0:return
	potions[index]-=1
	run_potions+=1
	potion_cd=0.45
	if index==0:hp=minf(max_hp,hp+45)
	else:mana=minf(max_mana,mana+30)

func is_boss_floor()->bool:
	return bool(floors[floor_index-1].get("boss",floor_index==4))

func load_extension()->void:
	if campaign_extended:return
	campaign_extended=true
	floors.append_array(expansion_data["floors"].duplicate(true))
	rules["enemies"].merge(expansion_data["enemies"],true)
	if not story.is_empty():
		story["chapters"].append_array(expansion_data["chapters"].duplicate(true))
		story["epilogue"]=expansion_data["epilogue"]
	lore_data.append_array(expansion_data["lore"].duplicate(true))

func continue_campaign()->bool:
	if outcome!="win" or floor_index!=4 or campaign_extended:return false
	load_extension()
	protected_gold+=gold;gold=0
	load_floor(5)
	return true

func load_epilogue()->void:
	if epilogue_loaded:return
	load_extension()
	epilogue_loaded=true
	floors.append_array(epilogue_data["floors"].duplicate(true))
	rules["enemies"].merge(epilogue_data["enemies"],true)
	if not story.is_empty():story["chapters"].append_array(epilogue_data["chapters"].duplicate(true))
	lore_data.append_array(epilogue_data["lore"].duplicate(true))

func continue_epilogue()->bool:
	if outcome!="win" or floor_index!=8 or not campaign_extended or epilogue_loaded or challenge_tier!=0:return false
	load_epilogue();protected_gold+=gold;gold=0;load_floor(9)
	return true

func start_challenge()->bool:
	if outcome!="win" or not campaign_extended or floor_index not in [8,10] or challenge_tier>=int(expansion_data["endgame"]["maximumTier"]):return false
	challenge_tier+=1
	rewarded.clear()
	protected_gold+=gold;gold=0
	load_floor(int(expansion_data["endgame"]["start"]))
	return true

func interact()->void:
	if outcome=="dead":
		gold=floori(gold*0.9)
		var used:bool=shrine_used
		var old_vow:bool=vow
		var opened:bool=chest_opened
		var pending:Array[Dictionary]=drops.duplicate(true)
		var old_contract:String=contract_id
		var old_claimed:bool=contract_claimed
		load_floor(floor_index)
		contract_id=old_contract;contract_claimed=old_claimed
		drops.assign(pending)
		shrine_used=used;chest_opened=opened;vow=old_vow
		return
	if outcome!="play":return
	if use_shrine():return
	if not chest_opened and chest_pos!=Vector2.ZERO and pos.distance_to(chest_pos)<1.8:
		chest_opened=true
		var item:=Catalog.make_item(catalog,rng,roll_rarity("elite"),level+floor_index)
		drops.append({"pos":chest_pos,"gold":0,"rarity":item["rarity"],"power":1.0,"name":item["name"],"item":item})
		potions[0]=mini(20,potions[0]+1);potions[1]=mini(20,potions[1]+1)
		message="Le coffre restitue un legs et deux fioles."
		return
	for lore in lore_nodes:
		if not lore_seen.has(lore["id"]) and pos.distance_to(lore["pos"])<1.6:
			lore_seen.append(lore["id"]);message="%s — %s"%[lore["title"],lore["body"]];return
	if not objective_dead or pos.distance_to(center(plan["boss"]))>2:return
	claim_contract()
	if floor_index<(8 if challenge_tier>0 else floors.size()):
		protected_gold+=gold;gold=0
		layout_version=2
		vow=false
		load_floor(floor_index+1)
	else:
		if not exit_warning and drops.any(func(d:Dictionary)->bool:return int(d["rarity"])==4):
			exit_warning=true
			message="Le legs est au sol. F à nouveau pour partir sans lui."
			return
		outcome="win"
		if challenge_tier>highest_challenge:
			highest_challenge=challenge_tier
			essence+=3+challenge_tier
			if highest_challenge>=10:unlock_achievement("tier10")
			if highest_challenge>=20:unlock_achievement("tier20")
		if challenge_tier==0:
			unlock_achievement("act3" if campaign_extended else "act1")
			if floor_index==10:unlock_achievement("act4")
		message=epilogue_data["epilogue"] if floor_index==10 else story.get("epilogue","Veyre a encore un ciel. Échap : retour.")
		if not campaign_extended:message+=" | Suite : Acte II"
		else:
			if challenge_tier>=int(expansion_data["endgame"]["maximumTier"]):message+=" | Tous les paliers accomplis."
			else:message+=" | Épreuve : palier "+str(challenge_tier+1)
			if floor_index==8 and not epilogue_loaded and challenge_tier==0:message+=" | Acte IV facultatif"

func place_lore()->void:
	lore_nodes.clear()
	var i:int=0
	for entry in lore_data:
		if int(entry["floor"])!=floor_index:continue
		var room:Dictionary=plan["rooms"][i%plan["rooms"].size()]
		var node:Dictionary=entry.duplicate()
		node["pos"]=center(room["center"]+Vector2i(-1,-1))
		lore_nodes.append(node)
		i+=1

static func pack_point(point:Vector2)->Array:
	return [point.x,point.y]

static func point_valid(value:Variant)->bool:
	return value is Array and value.size()==2 and (value[0] is float or value[0] is int) and (value[1] is float or value[1] is int) and is_finite(float(value[0])) and is_finite(float(value[1]))

static func unpack_point(value:Array)->Vector2:
	return Vector2(float(value[0]),float(value[1]))

func snapshot()->Dictionary:
	var stored_enemies:Array[Dictionary]=[]
	for e in enemies:
		var row:Dictionary=e.duplicate(true)
		for key in ["pos","home","facing"]:row[key]=pack_point(e[key])
		row["route"]=[]
		stored_enemies.append(row)
	var stored_drops:Array[Dictionary]=[]
	for d in drops:
		var row:Dictionary=d.duplicate(true)
		row["pos"]=pack_point(d["pos"])
		stored_drops.append(row)
	return {"epilogue_loaded":epilogue_loaded,"contract_id":contract_id,"contract_claimed":contract_claimed,"bestiary":bestiary.duplicate(),"achievements":achievements.duplicate(),"stash":stash.duplicate(true),"highest_challenge":highest_challenge,"campaign_extended":campaign_extended,"challenge_tier":challenge_tier,"essence":essence,"specialization":specialization,"completed_chapters":completed_chapters.duplicate(),"layout_version":layout_version,"rewarded":rewarded.duplicate(),"discovered":discovered.duplicate(),"floor_kills":floor_kills,"chest_opened":chest_opened,"attribute_points":attribute_points,"run_damage":run_damage,"run_potions":run_potions,"run_dodges":run_dodges,"equipment":equipment.duplicate(true),"ranks":ranks.duplicate(),"selected_skills":selected_skills.duplicate(),"allocated":allocated.duplicate(),"shrine_used":shrine_used,"shrine_bonus":shrine_bonus,"shrine_slow":shrine_slow,"protected_gold":protected_gold,"bell_hits":bell_hits,"version":1,"class":class_id,"seed":str(seed_value),"rng":str(rng.state),"floor":floor_index,"pos":pack_point(pos),"hp":hp,"max_hp":max_hp,"mana":mana,"max_mana":max_mana,"stamina":stamina,"armor":armor,"ar":attack_rating,"gold":gold,"level":level,"xp":xp,"skill_points":skill_points,"primary_rank":primary_rank,"secondary_rank":secondary_rank,"potions":potions.duplicate(),"inventory":inventory.duplicate(true),"weapon_power":weapon_power,"weapon_name":weapon_name,"enemies":stored_enemies,"drops":stored_drops,"next_id":next_id,"objective_dead":objective_dead,"boss_engaged":boss_engaged,"vow":vow,"deaths":deaths,"kills":kills,"seconds":seconds,"lore_seen":lore_seen.duplicate(),"outcome":outcome}

func restore(saved:Dictionary)->bool:
	for key in ["version","floor","challenge_tier","highest_challenge","layout_version","attribute_points","protected_gold","floor_kills","run_potions","run_dodges","essence","bell_hits"]:
		var value:Variant=saved.get(key,0)
		if not (value is int or value is float) or not is_finite(float(value)) or float(value)!=int(value) or float(value)<0 or float(value)>1000000000:return false
	for key in ["run_damage","shrine_bonus","shrine_slow"]:
		var value:Variant=saved.get(key,0)
		if not (value is int or value is float) or not is_finite(float(value)) or float(value)<0:return false
	for key in ["campaign_extended","epilogue_loaded","objective_dead","boss_engaged","vow","chest_opened","shrine_used"]:
		if not saved.get(key,false) is bool:return false
	if not saved.get("specialization","") is String or not saved.get("contract_id","") is String or not saved.get("contract_claimed",false) is bool:return false
	if saved.get("contract_id","")!="" and not CONTRACTS.has(saved["contract_id"]):return false
	if saved.get("contract_claimed",false) and saved.get("contract_id","")=="":return false
	if int(saved.get("version",0))!=1 or saved.get("class","")!=class_id or str(saved.get("seed",""))!=str(seed_value):return false
	var index:int=int(saved.get("floor",0))
	if bool(saved.get("campaign_extended",false)):load_extension()
	if bool(saved.get("epilogue_loaded",false)):
		if not campaign_extended:return false
		load_epilogue()
	challenge_tier=int(saved.get("challenge_tier",0))
	highest_challenge=int(saved.get("highest_challenge",0))
	if highest_challenge<0 or highest_challenge>challenge_tier:return false
	if challenge_tier<0 or challenge_tier>int(expansion_data["endgame"]["maximumTier"]) or (challenge_tier>0 and (not campaign_extended or index<7 or index>8)):return false
	if index<1 or index>floors.size() or not point_valid(saved.get("pos")):return false
	var numbers:Array[String]=["hp","max_hp","mana","max_mana","stamina","armor","ar","gold","level","xp","skill_points","primary_rank","secondary_rank","weapon_power","next_id","deaths","kills","seconds"]
	for key in numbers:
		var value:Variant=saved.get(key)
		if not (value is float or value is int) or not is_finite(float(value)) or float(value)<0:return false
	for key in ["gold","level","xp","skill_points","primary_rank","secondary_rank","next_id","deaths","kills"]:
		if float(saved[key])!=int(saved[key]) or float(saved[key])>1000000000:return false
	if int(saved["level"])<1 or int(saved["level"])>30 or float(saved["max_hp"])<=0 or float(saved["weapon_power"])<1:return false
	if not saved.get("stash",[]) is Array or saved.get("stash",[]).size()>60:return false
	for item in saved.get("stash",[]):
		if not Catalog.valid_item(catalog,item):return false
	if not saved.get("inventory") is Array or saved["inventory"].size()>40 or not saved.get("potions") is Array or saved["potions"].size()!=2:return false
	if not saved.get("enemies") is Array or saved["enemies"].size()>40 or not saved.get("drops") is Array or saved["drops"].size()>1000:return false
	if saved.get("outcome","play") not in ["play","win","dead"]:return false
	if not saved.get("lore_seen") is Array or saved["lore_seen"].size()>18 or not saved.get("weapon_name") is String:return false
	if not saved.get("bestiary",{}) is Dictionary or saved.get("bestiary",{}).size()>32 or not saved.get("achievements",[]) is Array or saved.get("achievements",[]).size()>32:return false
	if not saved.get("completed_chapters",[]) is Array or saved.get("completed_chapters",[]).size()>10:return false
	for ch in saved.get("completed_chapters",[]):
		if not (ch is int or ch is float) or not is_finite(float(ch)) or float(ch)!=int(ch) or int(ch)<1 or int(ch)>floors.size():return false
	for key in ["rewarded","discovered"]:
		if not saved.get(key,{}) is Dictionary or saved.get(key,{}).size()>5000:return false
	var seen_enemies:Dictionary={}
	for e in saved["enemies"]:
		if not e is Dictionary or not rules["enemies"].has(e.get("kind")) or not rules["rank"].has(e.get("rank")):return false
		for key in ["pos","home","facing"]:
			if not point_valid(e.get(key)):return false
		for key in ["id","hp","max_hp","damage","cd","recover","path_cd","bleed","bleed_time"]:
			var n:Variant=e.get(key)
			if not (n is float or n is int) or not is_finite(float(n)):return false
		if float(e["id"])!=int(e["id"]) or float(e["damage"])<0 or float(e["damage"])>100000:return false
		if not e.get("summoned") is bool or int(e["id"])<0 or seen_enemies.has(int(e["id"])) or float(e["max_hp"])<=0 or float(e["hp"])<0 or float(e["hp"])>float(e["max_hp"]):return false
		seen_enemies[int(e["id"])]=true
		if e.has("effects"):
			if not e["effects"] is Dictionary or e["effects"].size()>24:return false
			for key in e["effects"]:
				var effect:Variant=e["effects"][key]
				if not effect is Dictionary or not effect.has("left"):return false
				for field in effect:
					if field=="id":continue
					var val:Variant=effect[field]
					if not (val is float or val is int) or not is_finite(float(val)) or absf(float(val))>100000:return false
	for d in saved["drops"]:
		if not d is Dictionary or not point_valid(d.get("pos")) or not d.has("gold") or not d.has("rarity") or not d.has("name") or not d.has("power"):return false
		for key in ["gold","rarity","power"]:
			var value:Variant=d[key]
			if not (value is int or value is float) or not is_finite(float(value)) or float(value)<(-1 if key=="rarity" else 0) or float(value)>1000000:return false
		if float(d["gold"])!=int(d["gold"]) or float(d["rarity"])!=int(d["rarity"]) or int(d["rarity"])>4 or not d["name"] is String:return false
		if d.has("item") and not Catalog.valid_item(catalog,d["item"]):return false
	for item in saved["inventory"]:
		if not item is Dictionary or not item.get("name") is String or not (item.get("power") is float or item.get("power") is int):return false
	for n in saved["potions"]:
		if not (n is float or n is int) or not is_finite(float(n)) or float(n)!=int(n) or int(n)<0 or int(n)>20:return false
	if saved.has("equipment"):
		if not saved["equipment"] is Dictionary or not saved.get("ranks") is Dictionary or not saved.get("selected_skills") is Array or saved["selected_skills"].size()!=2:return false
		for slot in saved["equipment"]:
			if not Catalog.SLOTS.has(slot) or not Catalog.valid_item(catalog,saved["equipment"][slot]):return false
			var base:=Catalog.by_id(catalog["bases"],saved["equipment"][slot]["baseId"])
			if base["slot"]!=slot and not (base["slot"]=="ring" and slot in ["ring1","ring2"]):return false
		for id in saved["ranks"]:
			if not id is String:return false
			var rank:Variant=saved["ranks"][id]
			if not (rank is int or rank is float) or not is_finite(float(rank)) or float(rank)!=int(rank):return false
			var s:=Catalog.by_id(catalog["skills"],id)
			if s.is_empty() or s["classId"]!=class_id or int(saved["ranks"][id])<1 or int(saved["ranks"][id])>int(s["maxRank"]):return false
		for id in saved["selected_skills"]:
			if not id is String:return false
			var s:=Catalog.by_id(catalog["skills"],id)
			if s.is_empty() or s["passive"]!="" or int(saved["ranks"].get(id,0))<1:return false
		equipment=saved["equipment"].duplicate(true)
		ranks=saved["ranks"].duplicate()
		selected_skills=saved["selected_skills"].duplicate()
		for item in saved["inventory"]:
			if not Catalog.valid_item(catalog,item):return false
	layout_version=int(saved.get("layout_version",1 if not saved.has("rewarded") else 2))
	if layout_version not in [1,2]:return false
	load_floor(index)
	contract_id=saved.get("contract_id","");contract_claimed=saved.get("contract_claimed",false)
	pos=unpack_point(saved["pos"])
	if not valid_position(pos):pos=center(plan["start"])
	max_hp=float(saved["max_hp"]);hp=clampf(float(saved["hp"]),0.0,max_hp)
	max_mana=float(saved["max_mana"]);mana=clampf(float(saved["mana"]),0.0,max_mana)
	stamina=clampf(float(saved["stamina"]),0,100);armor=float(saved["armor"]);attack_rating=float(saved["ar"])
	gold=int(saved["gold"]);level=int(saved["level"]);xp=int(saved["xp"]);skill_points=int(saved["skill_points"])
	primary_rank=clampi(int(saved["primary_rank"]),1,5);secondary_rank=clampi(int(saved["secondary_rank"]),1,5)
	potions.assign([int(saved["potions"][0]),int(saved["potions"][1])])
	inventory.assign(saved["inventory"])
	stash.assign(saved.get("stash",[]))
	weapon_power=float(saved["weapon_power"]);weapon_name=saved["weapon_name"]
	enemies.clear()
	for original in saved["enemies"]:
		var row:Dictionary=original.duplicate(true)
		for key in ["pos","home","facing"]:row[key]=unpack_point(row[key])
		row["route"]=[]
		enemies.append(row)
	drops.clear()
	for original in saved["drops"]:
		var row:Dictionary=original.duplicate(true)
		row["pos"]=unpack_point(row["pos"])
		drops.append(row)
	next_id=int(saved["next_id"])
	objective_dead=bool(saved.get("objective_dead",false));boss_engaged=bool(saved.get("boss_engaged",false));vow=bool(saved.get("vow",false))
	deaths=int(saved["deaths"]);kills=int(saved["kills"]);seconds=float(saved["seconds"])
	lore_seen.clear()
	for id in saved["lore_seen"]:
		if id is String and not lore_seen.has(id):lore_seen.append(id)
	var restored_outcome:String=str(saved.get("outcome","play"))
	outcome=restored_outcome if restored_outcome in ["play","win","dead"] else "play"
	var state_text:String=str(saved.get("rng",""))
	if state_text.is_valid_int():rng.state=state_text.to_int()
	if saved.has("equipment"):
		allocated={}
		if saved.get("allocated") is Dictionary:
			var total:int=0
			for key in saved["allocated"]:
				var v:Variant=saved["allocated"][key]
				if key not in ["str","dex","int","vit","nrg"] or not (v is int or v is float) or float(v)<0 or float(v)>87:return false
				allocated[key]=int(v);total+=int(v)
			if total>3*(level-1):return false
		attribute_points=clampi(int(saved.get("attribute_points",0)),0,87)
		protected_gold=maxi(0,int(saved.get("protected_gold",0)))
		rewarded=saved.get("rewarded",{}).duplicate() if saved.get("rewarded") is Dictionary else {}
		discovered=saved.get("discovered",{}).duplicate() if saved.get("discovered") is Dictionary else {}
		floor_kills=maxi(0,int(saved.get("floor_kills",0)))
		completed_chapters.clear()
		if saved.get("completed_chapters") is Array:
			for ch in saved["completed_chapters"]:
				if int(ch)>=1 and int(ch)<=floors.size() and not completed_chapters.has(int(ch)):completed_chapters.append(int(ch))
		chest_opened=bool(saved.get("chest_opened",false))
		run_damage=maxf(0,float(saved.get("run_damage",0)))
		run_potions=maxi(0,int(saved.get("run_potions",0)))
		run_dodges=maxi(0,int(saved.get("run_dodges",0)))
		essence=clampi(int(saved.get("essence",0)),0,1000000)
		specialization=str(saved.get("specialization",""))
		if specialization!="" and (specialization_def().is_empty() or specialization_def()["classId"]!=class_id or level<int(specialization_def()["unlock"])):return false
		refresh_gear()
		shrine_used=bool(saved.get("shrine_used",false))
		shrine_bonus=clampf(float(saved.get("shrine_bonus",0)),0,60)
		shrine_slow=clampf(float(saved.get("shrine_slow",0)),0,45)
		bell_hits=maxi(0,int(saved.get("bell_hits",0)))
	bestiary.clear()
	for key in saved.get("bestiary",{}):
		var value:Variant=saved["bestiary"][key]
		if not rules["enemies"].has(key) or not (value is int or value is float) or not is_finite(float(value)) or float(value)!=int(value) or value<0 or value>1000000:return false
		bestiary[key]=int(value)
	achievements.clear()
	for id in saved.get("achievements",[]):
		if id not in ["first_blood","hundred","act1","act3","act4","tier10","tier20"]:return false
		unlock_achievement(id)
	message="Le registre te rend ton nom. Partie chargée."
	return true
