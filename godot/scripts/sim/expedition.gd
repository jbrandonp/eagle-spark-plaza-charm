extends RefCounted
## Integrated native vertical-slice experiment. Presentation is separate.
const Dungeon = preload("res://scripts/sim/dungeon.gd")
const Combat = preload("res://scripts/sim/combat.gd")
const Design = preload("res://scripts/sim/design.gd")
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

func _init(campaign:Dictionary, combat:Dictionary, traits:Dictionary, class_data:Dictionary, floor_data:Array, selected:String, seed_number:int)->void:
	rules=campaign
	balance=combat
	design=traits
	classes=class_data
	floors=floor_data
	class_id=selected if classes.has(selected) else "ashen"
	seed_value=seed_number
	rng.seed=seed_value
	var c:Dictionary=classes[class_id]
	max_hp=float(c["base_hp"])+float(c["attrs"]["vit"])*float(c["hp_per_vit"])
	max_mana=float(c["base_mana"])+float(c["attrs"]["nrg"])*float(c["mana_per_nrg"])
	move_speed=float(c["move"])
	attack_rating=float(c["base_ar"])+float(c["attrs"]["dex"])*2
	load_floor(1)

static func center(tile:Vector2i)->Vector2:
	return Vector2((tile.x+0.5)*2,(tile.y+0.5)*2)

static func tile_of(p:Vector2)->Vector2i:
	return Vector2i(floori(p.x/2),floori(p.y/2))

func load_floor(index:int)->void:
	floor_index=index
	plan=Dungeon.generate(seed_value,index,floors)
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
	objective_dead=false
	exit_warning=false
	outcome="play"
	for spawn in plan["spawns"]:
		spawn_enemy(String(spawn["enemy"]),String(spawn["rank"]),center(spawn["tile"]),false)
	message="%s — trouve le gardien."%floors[index-1]["name"]
	place_lore()

func spawn_enemy(kind:String,rank:String,at:Vector2,summoned:bool)->void:
	if enemies.size()>=40:
		for i in range(enemies.size()-1,-1,-1):
			if bool(enemies[i]["summoned"]) and float(enemies[i]["hp"])<=0:enemies.remove_at(i)
	if enemies.size()>=40:return
	var e:Dictionary=rules["enemies"][kind]
	var mult:Dictionary=rules["rank"][rank]
	var depth:float=maxf(0,floor_index-float(e["home"]))
	var maximum:float=float(e["hp"])*float(mult["hp"])*(1+0.18*depth)
	enemies.append({"id":next_id,"kind":kind,"rank":rank,"pos":at,"home":at,"hp":maximum,"max_hp":maximum,"damage":float(e["damage"])*float(mult["damage"])*(1+0.10*depth),"cd":0.5,"recover":0.0,"facing":Vector2(0,1),"route":[],"path_cd":0.0,"bleed":0.0,"bleed_time":0.0,"summoned":summoned})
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
			if pos.distance_to(goal)<=float(rules["player"]["base_range"]) and clear_line(pos,goal):return Vector2.ZERO
			if clear_line(pos,goal):return pos.direction_to(goal)
			if route.is_empty() or route.back()!=tile_of(goal):route=Dungeon.astar(tiles,tile_of(pos),tile_of(goal))
	if not has_goal:return Vector2.ZERO
	if pos.distance_to(goal)<0.14:has_goal=false;return Vector2.ZERO
	if clear_line(pos,goal):return pos.direction_to(goal)
	while not route.is_empty() and pos.distance_to(center(route[0]))<0.18:route.pop_front()
	if route.is_empty():return Vector2.ZERO
	return pos.direction_to(center(route[0]))

func hit_enemy(e:Dictionary,raw:float,kind:String,can_miss:bool=true,bleed:float=0)->bool:
	if float(e["hp"])<=0:return false
	var def:Dictionary=rules["enemies"][e["kind"]]
	if can_miss and rng.randf()>Combat.hit_chance(attack_rating,float(def["defense"]),balance):return false
	var damage:=Combat.mitigate(raw,kind,float(def["armor"]),0,balance)
	e["hp"]=maxf(0,float(e["hp"])-damage)
	if bleed>0:
		e["bleed"]=maxf(float(e["bleed"]),bleed)
		e["bleed_time"]=3.0
	if float(e["hp"])<=0:kill_enemy(e)
	return true

func kill_enemy(e:Dictionary)->void:
	if bool(e["summoned"]):return
	kills+=1
	var rank:String=e["rank"]
	var mult:Dictionary=rules["rank"][rank]
	xp+=floori((6+4*(floor_index+1))*float(mult["xp"]))
	while level<30 and xp>=Combat.xp_to_next(level,balance):
		xp-=Combat.xp_to_next(level,balance)
		level+=1
		skill_points+=1
		max_hp+=5
		max_mana+=2
		attack_rating+=2
		hp=max_hp
		mana=max_mana
		stamina=100
	if level>=30:xp=0
	var amount:int=roundi(rng.randi_range(2,5)*(floor_index+1)*(1.25 if vow else 1.0))
	drops.append({"pos":e["pos"],"gold":amount,"rarity":-1,"power":0.0,"name":""})
	var chance:float=0.12 if rank=="normal" else 0.6 if rank=="elite" else 1.0
	if rng.randf()<chance:
		var rarity:int=roll_rarity(rank)
		if rank=="guardian":rarity=maxi(2,rarity)
		if rank=="boss":rarity=4
		var names:Array=rules["loot"]["rarity_names"]
		var power:Array=rules["loot"]["power"]
		var item_name:String="Relique %s"%names[rarity]
		if rarity==4:item_name={"ashen":"Cloche de cendre","lector":"Page non écrite","nightwire":"Fil d’ourlet"}[class_id]
		drops.append({"pos":Vector2(e["pos"])+Vector2(0.35,0),"gold":0,"rarity":rarity,"power":float(power[rarity])*(1+0.07*(floor_index-1)),"name":item_name})
	if rank=="guardian" or rank=="boss":
		objective_dead=true
		message="Le gardien tombe. La sortie est ouverte."
		if rank=="boss":
			for other in enemies:
				if bool(other["summoned"]):other["hp"]=0.0
			warnings.clear()
			projectiles.clear()
			message="La cloche se tait. Le legs attend."

func roll_rarity(rank:String)->int:
	var weights:=Design.rarity_weights(rank,25 if vow else 0,design)
	var value:=rng.randf()
	for i in range(weights.size()):
		value-=weights[i]
		if value<0:return i
	return weights.size()-1

func player_damage(raw:float,kind:String)->void:
	if immunity>0 or outcome!="play":return
	var protection:float=armor+(40.0 if buff_timer>0 else 0.0)
	hp=maxf(0,hp-Combat.mitigate(Design.vow_damage(raw,vow,design),kind,protection,0,balance))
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
		var raw:float=float(rules["player"]["weapon_damage"][class_id])*weapon_power*scale*trait_mult
		if hit_enemy(e,raw,"physical"):
			rewarded=true
			rear_hit=rear_hit or rear
	if basic:
		var reward:=Design.basic_reward(class_id,rewarded,rear_hit,design)
		stamina=minf(100,stamina+float(reward["stamina"]))
		mana=minf(max_mana,mana+float(reward["mana"]))

func cast(primary:bool,aim:Vector2)->void:
	if dodge_timer>0 or windup>0:return
	var key:String="primary" if primary else "secondary"
	var def:Dictionary=rules["skills"][class_id][key]
	var cd:float=primary_cd if primary else secondary_cd
	if cd>0:return
	var cost:float=float(def["cost"])
	var resource:String=def["resource"]
	if resource=="mana":
		if mana<cost:return
		mana-=cost
	else:
		if stamina<cost:return
		stamina-=cost
		regen_pause=float(rules["player"]["stamina_pause"])
	if primary:primary_cd=float(def["cooldown"])
	else:secondary_cd=float(def["cooldown"])
	var rank:int=primary_rank if primary else secondary_rank
	var mult:float=1+0.12*(rank-1)
	var direction:Vector2=pos.direction_to(aim)
	if direction.length()<0.01:direction=facing
	if class_id=="ashen":
		if primary:melee(direction,float(def["range"]),float(def["arc"]),float(def["scale"])*mult,false)
		else:buff_timer=float(def["duration"])
	elif class_id=="lector" and primary:
		var location:=pos+direction*minf(pos.distance_to(aim),float(def["range"]))
		if valid_position(location,0.0) and clear_line(pos,location):
			zones.append({"pos":location,"radius":float(def["radius"]),"damage":float(def["damage"])*mult,"delay":float(def["delay"]),"life":float(def["delay"])+float(def["lifetime"]),"tick":0.0})
	elif class_id=="nightwire" and not primary:
		melee(direction,float(def["range"]),float(def["arc"]),float(def["scale"])*mult,false)
	else:
		var raw:float=float(def["damage"])
		if class_id=="nightwire":raw+=float(def["scale"])*float(rules["player"]["weapon_damage"][class_id])*weapon_power
		launch(pos,direction,float(def["speed"]),float(def["range"]),raw*mult,"fire" if class_id=="lector" else "physical",true,float(def.get("bleed",0)))

func launch(at:Vector2,direction:Vector2,speed:float,distance:float,raw:float,kind:String,friendly:bool,bleed:float=0)->void:
	if projectiles.size()>=32:return
	projectiles.append({"pos":at,"direction":direction,"speed":speed,"left":distance,"damage":raw,"type":kind,"friendly":friendly,"bleed":bleed})

func announce(e:Dictionary,at:Vector2,shape:String,direction:Vector2,radius:float,delay:float)->void:
	if warnings.size()>=24:return
	var def:Dictionary=rules["enemies"][e["kind"]]
	warnings.append({"source":int(e["id"]),"pos":at,"shape":shape,"direction":direction,"radius":radius,"delay":delay,"left":delay,"damage":float(e["damage"]),"type":def["type"]})

func ai(e:Dictionary,dt:float)->void:
	if float(e["hp"])<=0:return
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
		if not boss_engaged and pos.distance_to(boss_center)>9:return
		boss_engaged=true
		boss_patterns(e,dt)
	if dist>10 or float(e["recover"])>0:return
	e["facing"]=ep.direction_to(pos)
	if dist<=float(def["range"]) and clear_line(ep,pos):
		if float(e["cd"])<=0 and warnings.size()<8:
			var shape:String="projectile" if e["kind"]=="ash_cultist" else "line" if e["kind"]=="grave_brute" else "circle"
			announce(e,ep,shape,ep.direction_to(pos),float(def["radius"]),float(def["windup"]))
			e["cd"]=float(def["windup"])+float(def["recovery"])
			e["recover"]=float(def["windup"])+float(def["recovery"])*0.45
		return
	if dist>9 or ep.distance_to(e["home"])>14:
		if e["rank"]!="boss":return
	var direction:=ep.direction_to(pos)
	if not clear_line(ep,pos):
		e["path_cd"]=float(e["path_cd"])-dt
		if float(e["path_cd"])<=0:
			e["route"]=Dungeon.astar(tiles,tile_of(ep),tile_of(pos))
			e["path_cd"]=0.4
		var path:Array=e["route"]
		while not path.is_empty() and ep.distance_to(center(path[0]))<0.18:path.pop_front()
		if path.is_empty():return
		direction=ep.direction_to(center(path[0]))
	e["pos"]=slide(ep,direction*float(def["speed"])*dt,0.2)

func boss_patterns(e:Dictionary,dt:float)->void:
	var ratio:float=float(e["hp"])/float(e["max_hp"])
	bell_timer-=dt
	if bell_timer<=0:
		bell_timer=2.0 if ratio<0.7 else 2.4
		announce(e,pos,"circle",Vector2.ZERO,1.6,0.55)
	if ratio<0.7:
		spike_timer-=dt
		if spike_timer<=0:
			spike_timer=5
			for i in range(3):
				var location:=pos+Vector2(rng.randf_range(-3,3),rng.randf_range(-3,3))
				if valid_position(location,0.0):announce(e,location,"circle",Vector2.ZERO,1.0,0.45)
	if ratio<0.35:
		summon_timer-=dt
		if summon_timer<=0:
			summon_timer=8
			var alive:int=0
			for other in enemies:
				if bool(other["summoned"]) and float(other["hp"])>0:alive+=1
			for i in range(mini(2,4-alive)):
				var location:Vector2=Vector2(e["pos"])+Vector2(1.5 if i==0 else -1.5,0)
				if valid_position(location):spawn_enemy("bone_thrall","normal",location,true)

func tick(dt:float,wish:Vector2,aim:Vector2,basic:bool,primary:bool,secondary:bool,dodge:bool)->void:
	if outcome!="play":return
	seconds+=dt
	var p:Dictionary=rules["player"]
	attack_cd=maxf(0,attack_cd-dt)
	primary_cd=maxf(0,primary_cd-dt)
	secondary_cd=maxf(0,secondary_cd-dt)
	buff_timer=maxf(0,buff_timer-dt)
	dodge_timer=maxf(0,dodge_timer-dt)
	immunity=maxf(0,immunity-dt)
	regen_pause=maxf(0,regen_pause-dt)
	potion_cd=maxf(0,potion_cd-dt)
	if regen_pause<=0:stamina=minf(100,stamina+float(p["stamina_regen"])*dt)
	mana=minf(max_mana,mana+1.6*dt)
	hp=minf(max_hp,hp+0.5*dt)
	var direction:=move_direction(wish)
	if dodge and dodge_timer<=0 and stamina>=float(p["dodge_cost"]):
		dodge_dir=direction if direction.length()>0.01 else facing
		dodge_timer=float(p["dodge_recovery"])
		immunity=float(p["immunity"])
		stamina-=float(p["dodge_cost"])
		regen_pause=float(p["stamina_pause"])
		windup=0
	var moving_dodge:bool=dodge_timer>float(p["dodge_recovery"])-float(p["dodge_duration"])
	if moving_dodge:direction=dodge_dir
	if direction.length()>0.01:facing=direction.normalized()
	pos=slide(pos,direction*move_speed*(float(p["dodge_speed"]) if moving_dodge else 1.0)*dt)
	if windup>0:
		windup-=dt
		if windup<=0:melee(attack_dir,float(p["base_range"])+0.3,50,1,true)
	var target:=enemy_by_id(target_id)
	var auto:bool=not target.is_empty() and pos.distance_to(target["pos"])<=float(p["base_range"])
	if (basic or auto) and attack_cd<=0 and dodge_timer<=0:
		attack_dir=pos.direction_to(target["pos"] if auto else aim)
		if attack_dir.length()<0.01:attack_dir=facing
		attack_cd=float(p["weapon_period"][class_id])
		windup=attack_cd*0.55
	if primary:cast(true,aim)
	if secondary:cast(false,aim)
	for e in enemies.duplicate():ai(e,dt)
	for i in range(warnings.size()-1,-1,-1):
		if i>=warnings.size():continue
		var warning:Dictionary=warnings[i]
		warning["left"]=float(warning["left"])-dt
		if float(warning["left"])>0:continue
		warnings.remove_at(i)
		if enemy_by_id(int(warning["source"])).is_empty():continue
		var at:Vector2=warning["pos"]
		var dir:Vector2=warning["direction"]
		if warning["shape"]=="projectile":launch(at,dir,9,12,float(warning["damage"]),String(warning["type"]),false)
		elif warning["shape"]=="line":
			var relative:=pos-at
			var along:float=relative.dot(dir)
			if along>=0 and along<=4 and absf(relative.cross(dir))<=0.6:player_damage(float(warning["damage"]),String(warning["type"]))
		elif at.distance_to(pos)<=float(warning["radius"]):player_damage(float(warning["damage"]),String(warning["type"]))
	for i in range(projectiles.size()-1,-1,-1):
		if i>=projectiles.size():continue
		var shot:Dictionary=projectiles[i]
		var travel:float=float(shot["speed"])*dt
		var at:Vector2=Vector2(shot["pos"])+Vector2(shot["direction"])*travel
		shot["pos"]=at
		shot["left"]=float(shot["left"])-travel
		var remove:bool=float(shot["left"])<=0 or not valid_position(at,0.0)
		if not remove:
			if bool(shot["friendly"]):
				for e in enemies:
					if float(e["hp"])>0 and at.distance_to(e["pos"])<0.6:
						hit_enemy(e,float(shot["damage"]),String(shot["type"]),true,float(shot["bleed"]))
						remove=true
						break
			elif at.distance_to(pos)<0.55:
				player_damage(float(shot["damage"]),String(shot["type"]))
				remove=true
		if remove and i<projectiles.size():projectiles.remove_at(i)
	for i in range(zones.size()-1,-1,-1):
		var zone:Dictionary=zones[i]
		zone["life"]=float(zone["life"])-dt
		zone["delay"]=float(zone["delay"])-dt
		if float(zone["life"])<=0:zones.remove_at(i);continue
		if float(zone["delay"])>0:continue
		zone["tick"]=float(zone["tick"])-dt
		if float(zone["tick"])<=0:
			zone["tick"]=0.5
			for e in enemies:
				if float(e["hp"])>0 and Vector2(zone["pos"]).distance_to(e["pos"])<=float(zone["radius"]):
					hit_enemy(e,float(zone["damage"]),"fire",false)
	collect_nearby()

func collect_nearby()->void:
	for i in range(drops.size()-1,-1,-1):
		var drop:Dictionary=drops[i]
		if pos.distance_to(drop["pos"])>0.85:continue
		if int(drop["gold"])>0:gold+=int(drop["gold"])
		elif inventory.size()<int(rules["loot"]["inventory_cap"]):
			inventory.append({"name":drop["name"],"rarity":drop["rarity"],"power":drop["power"]})
			message="Trouvé : %s"%drop["name"]
		else:continue
		drops.remove_at(i)

func equip_best()->void:
	var best:int=-1
	for i in range(inventory.size()):
		if float(inventory[i]["power"])>weapon_power and (best<0 or float(inventory[i]["power"])>float(inventory[best]["power"])):best=i
	if best<0:return
	var item:Dictionary=inventory.pop_at(best)
	if weapon_power>1:inventory.append({"name":weapon_name,"rarity":0,"power":weapon_power})
	weapon_power=float(item["power"])
	weapon_name=item["name"]

func upgrade(primary:bool)->void:
	if skill_points<=0:return
	if primary and primary_rank<5:primary_rank+=1;skill_points-=1
	elif not primary and secondary_rank<5:secondary_rank+=1;skill_points-=1

func potion(index:int)->void:
	if potion_cd>0 or index<0 or index>1 or potions[index]<=0:return
	potions[index]-=1
	potion_cd=0.45
	if index==0:hp=minf(max_hp,hp+45)
	else:mana=minf(max_mana,mana+30)

func interact()->void:
	if outcome=="dead":
		gold=floori(gold*0.9)
		load_floor(floor_index)
		return
	if outcome!="play":return
	for lore in lore_nodes:
		if not lore_seen.has(lore["id"]) and pos.distance_to(lore["pos"])<1.6:
			lore_seen.append(lore["id"]);message="%s — %s"%[lore["title"],lore["body"]];return
	if not objective_dead or pos.distance_to(center(plan["boss"]))>2:return
	if floor_index<4:
		load_floor(floor_index+1)
	else:
		if not exit_warning and drops.any(func(d:Dictionary)->bool:return int(d["rarity"])==4):
			exit_warning=true
			message="Le legs est au sol. F à nouveau pour partir sans lui."
			return
		outcome="win"
		message="Veyre a encore un ciel. Échap : retour."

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
	return {"version":1,"class":class_id,"seed":str(seed_value),"rng":str(rng.state),"floor":floor_index,"pos":pack_point(pos),"hp":hp,"max_hp":max_hp,"mana":mana,"max_mana":max_mana,"stamina":stamina,"armor":armor,"ar":attack_rating,"gold":gold,"level":level,"xp":xp,"skill_points":skill_points,"primary_rank":primary_rank,"secondary_rank":secondary_rank,"potions":potions.duplicate(),"inventory":inventory.duplicate(true),"weapon_power":weapon_power,"weapon_name":weapon_name,"enemies":stored_enemies,"drops":stored_drops,"next_id":next_id,"objective_dead":objective_dead,"boss_engaged":boss_engaged,"vow":vow,"deaths":deaths,"kills":kills,"seconds":seconds,"lore_seen":lore_seen.duplicate(),"outcome":outcome}

func restore(saved:Dictionary)->bool:
	if int(saved.get("version",0))!=1 or saved.get("class","")!=class_id or str(saved.get("seed",""))!=str(seed_value):return false
	var index:int=int(saved.get("floor",0))
	if index<1 or index>4 or not point_valid(saved.get("pos")):return false
	var numbers:Array[String]=["hp","max_hp","mana","max_mana","stamina","armor","ar","gold","level","xp","skill_points","primary_rank","secondary_rank","weapon_power","next_id","deaths","kills","seconds"]
	for key in numbers:
		var value:Variant=saved.get(key)
		if not (value is float or value is int) or not is_finite(float(value)) or float(value)<0:return false
	if int(saved["level"])<1 or int(saved["level"])>30 or float(saved["max_hp"])<=0 or float(saved["weapon_power"])<1:return false
	if not saved.get("inventory") is Array or saved["inventory"].size()>40 or not saved.get("potions") is Array or saved["potions"].size()!=2:return false
	if not saved.get("enemies") is Array or saved["enemies"].size()>40 or not saved.get("drops") is Array or saved["drops"].size()>1000:return false
	if not saved.get("lore_seen") is Array or saved["lore_seen"].size()>12 or not saved.get("weapon_name") is String:return false
	for e in saved["enemies"]:
		if not e is Dictionary or not rules["enemies"].has(e.get("kind")) or not rules["rank"].has(e.get("rank")):return false
		for key in ["pos","home","facing"]:
			if not point_valid(e.get(key)):return false
		for key in ["id","hp","max_hp","damage","cd","recover","path_cd","bleed","bleed_time"]:
			var n:Variant=e.get(key)
			if not (n is float or n is int) or not is_finite(float(n)):return false
		if not e.get("summoned") is bool:return false
	for d in saved["drops"]:
		if not d is Dictionary or not point_valid(d.get("pos")) or not d.has("gold") or not d.has("rarity") or not d.has("name") or not d.has("power"):return false
	for item in saved["inventory"]:
		if not item is Dictionary or not item.get("name") is String or not (item.get("power") is float or item.get("power") is int):return false
	for n in saved["potions"]:
		if not (n is float or n is int) or int(n)<0 or int(n)>20:return false
	load_floor(index)
	pos=unpack_point(saved["pos"])
	if not valid_position(pos):pos=center(plan["start"])
	max_hp=float(saved["max_hp"]);hp=clampf(float(saved["hp"]),0.0,max_hp)
	max_mana=float(saved["max_mana"]);mana=clampf(float(saved["mana"]),0.0,max_mana)
	stamina=clampf(float(saved["stamina"]),0,100);armor=float(saved["armor"]);attack_rating=float(saved["ar"])
	gold=int(saved["gold"]);level=int(saved["level"]);xp=int(saved["xp"]);skill_points=int(saved["skill_points"])
	primary_rank=clampi(int(saved["primary_rank"]),1,5);secondary_rank=clampi(int(saved["secondary_rank"]),1,5)
	potions.assign([int(saved["potions"][0]),int(saved["potions"][1])])
	inventory.assign(saved["inventory"])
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
	message="Le registre te rend ton nom. Partie chargée."
	return true
