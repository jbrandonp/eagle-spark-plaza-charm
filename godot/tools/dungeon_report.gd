extends SceneTree
const Dungeon=preload("res://scripts/sim/dungeon.gd")
const Design=preload("res://scripts/sim/design.gd")
func _initialize()->void:
	var floors:Array=JSON.parse_string(FileAccess.get_file_as_string("res://data/floors.json"))
	var extension:Dictionary=JSON.parse_string(FileAccess.get_file_as_string("res://data/expansion.json"))
	floors.append_array(extension["floors"])
	var epilogue:Dictionary=JSON.parse_string(FileAccess.get_file_as_string("res://data/epilogue.json"))
	floors.append_array(epilogue["floors"])
	var issues:Array=[]
	var metrics:Array=[]
	for index in range(1,floors.size()+1):
		var length_sum:int=0
		var spawn_max:int=0
		var fingerprints:Dictionary={}
		for seed_value in range(1,126):
			var plan:=Dungeon.generate(seed_value,index,floors,Design.floor_mutator(seed_value,index))
			var path:=Dungeon.astar(plan["tiles"],plan["start"],plan["boss"])
			if path.is_empty():issues.append([index,seed_value,"boss unreachable"])
			length_sum+=path.size()
			spawn_max=maxi(spawn_max,plan["spawns"].size())
			fingerprints[plan["tiles"].hex_encode().sha256_text()]=true
			var objectives:int=0
			for spawn in plan["spawns"]:
				if not Dungeon.walkable(plan["tiles"],spawn["tile"]):issues.append([index,seed_value,"invalid spawn"])
				if spawn["rank"] in ["boss","guardian"]:objectives+=1
			if objectives!=1 or plan["spawns"].size()>40:issues.append([index,seed_value,"objective or actor budget"])
		metrics.append({"floor":index,"plans":125,"unique_layouts":fingerprints.size(),"mean_boss_path_tiles":float(length_sum)/125,"max_spawns":spawn_max})
	var dir:String=ProjectSettings.globalize_path("res://../qa-artifacts")
	DirAccess.make_dir_recursive_absolute(dir)
	var file:=FileAccess.open(dir+"/dungeon-report.json",FileAccess.WRITE)
	if file!=null:file.store_string(JSON.stringify({"plans":floors.size()*125,"issues":issues,"metrics":metrics},"  "));file.close()
	print("DUNGEON_REPORT ",JSON.stringify({"plans":floors.size()*125,"issues":issues,"metrics":metrics}))
	quit(1 if not issues.is_empty() or file==null else 0)
