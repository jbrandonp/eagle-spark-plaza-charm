extends SceneTree
## Automated player: only invokes the same native simulation commands as the scene.
## A completed attempt does not imply a win or human acceptance.
const Expedition=preload("res://scripts/sim/expedition.gd")
func data(name:String)->Variant:
	return JSON.parse_string(FileAccess.get_file_as_string("res://data/"+name+".json"))
func _initialize()->void:
	call_deferred("run_matrix")

func nearest_enemy(sim:RefCounted)->Dictionary:
	var best:Dictionary={}
	var distance:float=INF
	for e in sim.enemies:
		if float(e["hp"])<=0:continue
		var d:float=sim.pos.distance_to(e["pos"])
		if d<distance:best=e;distance=d
	return best

func dangerous(sim:RefCounted)->Vector2:
	for w in sim.warnings:
		if float(w["left"])>0.23 or not sim.clear_line(w["pos"],sim.pos):continue
		var delta:Vector2=sim.pos-Vector2(w["pos"])
		var threat:bool=delta.length()<float(w["radius"])+0.4
		if w["shape"] in ["line","projectile"]:
			var dir:Vector2=w["direction"]
			threat=delta.dot(dir)>0 and delta.dot(dir)<(4 if w["shape"]=="line" else 10) and absf(delta.cross(dir))<0.9
		if not threat:continue
		var away:=delta.normalized()
		if away.length()<0.1:away=Vector2.RIGHT
		if w["shape"] in ["line","projectile"]:
			away=Vector2(w["direction"]).orthogonal()
			if delta.dot(away)<0:away=-away
		for angle in [0.0,PI/2,-PI/2,PI]:
			var choice:=away.rotated(angle)
			if sim.walk_line(sim.pos,sim.pos+choice*1.1):return choice
	return Vector2.ZERO

func can_cast(sim:RefCounted,primary:bool,aim:Vector2)->bool:
	var s:Dictionary=sim.skill_def(primary)
	if float(sim.skill_cds.get(s["id"],0))>0 or sim.mana<float(s["mana"]) or sim.stamina<float(s["stamina"]) or sim.windup>0:return false
	if s["delivery"]=="self":return true
	var distance:float=sim.pos.distance_to(aim)
	var reach:float=float(s["radius"]) if s["delivery"]=="nova" else maxf(float(s["range"]),float(s["speed"])*float(s["lifetime"])) if s["delivery"]=="projectile" else float(s["range"])
	return distance<reach and sim.clear_line(sim.pos,aim)

func attempt(selected:String,seed_value:int,vow:bool,extended:bool=false,build_index:int=-1,challenge_goal:int=0,epilogue:bool=false)->Dictionary:
	var sim:=Expedition.new(data("campaign"),data("balance"),data("design_v3"),data("classes"),data("floors"),selected,seed_value)
	var dt:float=1.0/30.0
	var previous_floor:int=0
	var samples:Array[float]=[]
	var steps:int=0
	var begin:int=Time.get_ticks_usec()
	var completed:int=0
	var tier_results:Array=[]
	var last_recorded_tier:int=0
	var tier_started:float=0.0
	var tier_deaths:int=0
	var min_stamina:float=100.0
	var low_stamina_steps:int=0
	var tier_min_stamina:float=100.0
	var tier_low_stamina_steps:int=0
	var target:Dictionary={}
	var desired:Array=[]
	var preferred_bar:Array=[]
	if build_index>=0:
		var trees:Array={"ashen":["Entaille","Rempart","Cri"],"lector":["Sceau","Ruine","Maléfice"],"nightwire":["Lame","Trait","Alchimie"],"vigile":["Bastion","Lanterne","Verdict"]}[selected]
		preferred_bar={"ashen":[["ashen_cleave","ashen_execute"],["ashen_cleave","ashen_posture"],["ashen_shatter","ashen_hunt"]],"lector":[["lector_bolt","lector_name"],["lector_ember","lector_frost"],["lector_mark","lector_erase"]],"nightwire":[["night_cut","night_backstab"],["night_knife","night_fan"],["night_vial","night_oil"]],"vigile":[["vigile_rebuke","vigile_aegis"],["vigile_lantern","vigile_seal"],["vigile_verdict","vigile_sentence"]]}[selected][build_index]
		for skill in sim.catalog["skills"]:
			if skill["classId"]==selected and skill["tree"]==trees[build_index]:desired.append(skill["id"])
	for i in range(90000+challenge_goal*45000 if challenge_goal>0 else 90000 if epilogue else 60000 if extended else 27000):
		steps+=1
		if sim.outcome=="win":
			if sim.highest_challenge>last_recorded_tier:
				tier_results.append({"tier":sim.highest_challenge,"seconds":sim.seconds-tier_started,"deaths":sim.deaths-tier_deaths,"level":sim.level,"weapon":sim.weapon_name,"specialization":sim.specialization,"min_stamina":tier_min_stamina,"low_stamina_seconds":tier_low_stamina_steps*dt})
				last_recorded_tier=sim.highest_challenge
			if extended and sim.continue_campaign():previous_floor=0;target={}
			elif epilogue and sim.continue_epilogue():previous_floor=0;target={}
			elif challenge_goal>sim.highest_challenge and sim.start_challenge():
				previous_floor=0;target={};tier_started=sim.seconds;tier_deaths=sim.deaths;tier_min_stamina=100.0;tier_low_stamina_steps=0
			else:break
		if sim.outcome=="dead":
			if sim.deaths-tier_deaths>=5:break
			sim.interact();previous_floor=0;target={}
		if previous_floor!=sim.floor_index:
			previous_floor=sim.floor_index;sim.vow=vow
			if build_index>=0 and sim.level>=7:
				var path_id:String={"ashen":["bourreau","sentinelle","heraut"],"lector":["incendiaire","architecte","anatheme"],"nightwire":["duelliste","aiguille","distillateur"],"vigile":["vigile_bastion","vigile_lumiere","vigile_juge"]}[selected][build_index]
				sim.choose_specialization(path_id)
			for p in range(2):
				for j in range(2):sim.buy_potion(p)
		if i%30==0:
			while sim.skill_points>0:
				var prior:int=sim.skill_points
				if not desired.is_empty():
					for id in preferred_bar+desired:
						if int(sim.ranks.get(id,0))==0 and sim.learn(id):break
					if sim.skill_points==prior:
						for id in desired:
							if sim.learn(id):break
					for slot in range(2):
						var id:String=preferred_bar[slot]
						var skill:=Expedition.Catalog.by_id(sim.catalog["skills"],id)
						if int(sim.ranks.get(id,0))>0 and (skill["tags"].is_empty() or skill["tags"].any(func(tag:String)->bool:return sim.gear["tags"].has(tag))):
							sim.assign_skill(id,slot)
					if sim.skill_points<prior:continue
				sim.upgrade(selected in ["ashen","nightwire","vigile"])
				if sim.skill_points==prior:sim.upgrade(selected=="lector")
				if sim.skill_points==prior:break
			while sim.attribute_points>0:
				if not sim.allocate_attribute("vit" if sim.attribute_points%2==0 else "dex"):break
			sim.equip_best()
		if sim.hp<sim.max_hp*0.52:sim.potion(0)
		if sim.mana<sim.max_mana*0.3:sim.potion(1)
		if sim.objective_dead:
			completed=maxi(completed,sim.floor_index)
			var objective:Vector2=Expedition.center(sim.plan["boss"])
			if sim.pos.distance_to(objective)<1.9:sim.interact()
			elif i%15==0:sim.set_click(objective)
		elif i%15==0 or target.is_empty() or float(target.get("hp",0))<=0:
			target=nearest_enemy(sim)
			if not target.is_empty():sim.set_click(target["pos"])
		var aim:Vector2=target.get("pos",sim.pos)
		var avoid:=dangerous(sim)
		var basic:bool=not target.is_empty() and float(target.get("hp",0))>0 and sim.pos.distance_to(aim)<float(sim.gear["range"])+0.18 and sim.clear_line(sim.pos,aim)
		var primary:bool=not sim.objective_dead and can_cast(sim,true,aim)
		var secondary:bool=not sim.objective_dead and can_cast(sim,false,aim)
		# Reserve an escape when facing heavy physical attacks; no simulated stat is altered.
		if selected=="nightwire" and sim.challenge_tier>=15:
			var reserve:float=float(sim.rules["player"]["dodge_cost"])
			if sim.stamina<float(sim.skill_def(true)["stamina"])+reserve:primary=false
			if sim.stamina<float(sim.skill_def(false)["stamina"])+reserve:secondary=false
			if avoid.length()>0.1:primary=false;secondary=false
		if primary and secondary and sim.skill_def(false)["delivery"]=="self":primary=false
		else:secondary=secondary and not primary
		var start:int=Time.get_ticks_usec()
		sim.tick(dt,avoid,aim,basic and not primary and not secondary,primary,secondary,avoid.length()>0.1 and sim.stamina>=25)
		min_stamina=minf(min_stamina,sim.stamina);tier_min_stamina=minf(tier_min_stamina,sim.stamina)
		if sim.stamina<float(sim.rules["player"]["dodge_cost"]):low_stamina_steps+=1;tier_low_stamina_steps+=1
		if i%10==0:samples.append(float(Time.get_ticks_usec()-start)/1000.0)
		if avoid.length()>0.1 and not target.is_empty() and float(target.get("hp",0))>0:sim.set_click(target["pos"])
		if not is_finite(sim.hp) or not sim.valid_position(sim.pos):return {"error":"invalid simulation state","class":selected,"seed":seed_value,"vow":vow}
	samples.sort()
	return {"min_stamina":min_stamina,"low_stamina_seconds":low_stamina_steps*dt,"tier_results":tier_results,"challenge_goal":challenge_goal,"highest_challenge":sim.highest_challenge,"class":selected,"build":build_index,"bar":sim.selected_skills.duplicate(),"specialization":sim.specialization,"extended":extended,"seed":seed_value,"vow":vow,"outcome":sim.outcome,"floors_cleared":completed,"level":sim.level,"seconds":snappedf(sim.seconds,0.1),"deaths":sim.deaths,"kills":sim.kills,"potions":sim.run_potions,"dodges":sim.run_dodges,"damage":snappedf(sim.run_damage,0.1),"steps":steps,"last_floor":sim.floor_index,"last_mutator":sim.mutator,"last_hp":sim.hp,"last_mana":sim.mana,"last_stamina":sim.stamina,"last_position":[sim.pos.x,sim.pos.y],"last_target":target.get("kind",""),"last_target_hp":target.get("hp",0),"last_target_position":[target.get("pos",sim.pos).x,target.get("pos",sim.pos).y],"last_weapon":sim.weapon_name,"cpu_seconds":float(Time.get_ticks_usec()-begin)/1000000.0,"p95_tick_ms":samples[floori((samples.size()-1)*0.95)] if not samples.is_empty() else 0.0}

func run_matrix()->void:
	var full:bool=OS.get_cmdline_user_args().has("--full")
	var args:=OS.get_cmdline_user_args()
	var challenge:bool=args.has("--challenge")
	var goal:int=1 if challenge else 0
	var only_class:String=""
	var only_build:int=-1
	var only_seed:int=-1
	var strict:bool=args.has("--strict")
	for arg in args:
		if arg.begins_with("--tier="):goal=clampi(int(arg.trim_prefix("--tier=")),1,20);challenge=true
		if arg.begins_with("--class="):only_class=arg.trim_prefix("--class=")
		if arg.begins_with("--build="):only_build=int(arg.trim_prefix("--build="))
		if arg.begins_with("--seed="):only_seed=int(arg.trim_prefix("--seed="))
	var epilogue:bool=args.has("--epilogue")
	var extended:bool=args.has("--expansion") or challenge or epilogue
	var builds:bool=OS.get_cmdline_user_args().has("--builds")
	var seeds:Array=[only_seed] if only_seed>=0 else [7,12,22,42,99] if full else [12]
	var rows:Array=[]
	var failed:bool=false
	for selected in (["ashen","lector","nightwire","vigile"] if epilogue or only_class=="vigile" else ["ashen","lector","nightwire"]):
		if only_class!="" and selected!=only_class:continue
		for seed_value in seeds:
			for vow in ([false] if builds or challenge or args.has("--safe") else [false,true]):
				for build in ([only_build] if only_build>=0 else [0,1,2] if builds else [-1]):
					var row:=attempt(selected,seed_value,vow,extended,build,goal,epilogue)
					rows.append(row)
					failed=failed or row.has("error")
					print("PLAYTEST ",JSON.stringify(row))
	var summary:Dictionary={"goal":goal,"attempts":rows.size(),"wins":rows.filter(func(row:Dictionary)->bool:return row.get("outcome")=="win" and int(row.get("highest_challenge",-1))>=goal and (not epilogue or int(row.get("floors_cleared",0))>=10)).size(),"rows":rows,"note":"Bot actions only; CPU tick duration excludes rendering. Losses are reported, not disguised as wins."}
	var dir:String=ProjectSettings.globalize_path("res://../qa-artifacts")
	DirAccess.make_dir_recursive_absolute(dir)
	var file:=FileAccess.open(dir+("/godot-epilogue.json" if epilogue else "/godot-challenge.json" if challenge else "/godot-expansion.json" if extended else "/godot-builds.json" if builds else "/godot-playtests.json"),FileAccess.WRITE)
	if file!=null:file.store_string(JSON.stringify(summary,"  "))
	print("MATRIX ",JSON.stringify({"attempts":summary["attempts"],"wins":summary["wins"]}))
	quit(1 if failed or rows.is_empty() or (strict and summary["wins"]!=rows.size()) else 0)
