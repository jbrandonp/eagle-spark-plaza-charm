extends SceneTree
## Same seed + same inputs must give identical snapshots within this engine build.
const Expedition=preload("res://scripts/sim/expedition.gd")
func data(name:String)->Variant:
	return JSON.parse_string(FileAccess.get_file_as_string("res://data/"+name+".json"))
func replay(id:String,seed_value:int)->String:
	var sim:=Expedition.new(data("campaign"),data("balance"),data("design_v3"),data("classes"),data("floors"),id,seed_value)
	for i in range(1200):
		if sim.outcome!="play":break
		if i%30==0:sim.set_click(Expedition.center(sim.plan["boss"]))
		var aim:Vector2=Expedition.center(sim.plan["boss"])
		for e in sim.enemies:
			if float(e["hp"])>0 and sim.pos.distance_to(e["pos"])<sim.pos.distance_to(aim):aim=e["pos"]
		sim.tick(1.0/60.0,Vector2.ZERO,aim,i%3==0,i%20==0,i%37==0,i%101==0)
		if i%100==0:sim.potion(0)
	return JSON.stringify(sim.snapshot()).sha256_text()
func _initialize()->void:
	var failures:int=0
	for id in ["ashen","lector","nightwire","vigile"]:
		for seed_value in [12,99,42]:
			if replay(id,seed_value)!=replay(id,seed_value):failures+=1;push_error("Replay mismatch "+id+":"+str(seed_value))
	print("REPLAY cases=12 failures=",failures)
	quit(1 if failures>0 else 0)
