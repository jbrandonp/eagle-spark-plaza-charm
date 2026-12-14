extends Node
## Opt-in reproducible rendering workload. Never modifies the normal save.
var mode:String=""
var samples:Array[float]=[]
var elapsed:float=0
var frame_count:int=0
var previous_usec:int=0
var target:Dictionary={}
var route_timer:float=0
var output_path:String=""
var max_draw_calls:float=0
var max_objects:float=0
var max_static:float=0
var max_video:float=0
var completed:bool=false
var actions:int=0
var max_enemies:int=0
var max_projectiles:int=0
var max_warnings:int=0
var deaths:int=0
var kills:int=0
var measured_tier:int=0
var measured_floor:int=1
var initial_floor:int=0

func _ready()->void:
	var args:=OS.get_cmdline_user_args()
	mode="smoke" if args.has("--smoke-expedition") else "benchmark"
	for arg in args:
		if arg.begins_with("--benchmark-output="):output_path=arg.trim_prefix("--benchmark-output=")
	previous_usec=Time.get_ticks_usec()

func step(sim:RefCounted,dt:float)->void:
	if completed:return
	if sim.outcome=="dead":sim.interact()
	if sim.outcome!="play":return
	if initial_floor==0:initial_floor=sim.floor_index
	measured_tier=sim.challenge_tier;measured_floor=sim.floor_index
	max_enemies=maxi(max_enemies,sim.enemies.size())
	max_projectiles=maxi(max_projectiles,sim.projectiles.size())
	max_warnings=maxi(max_warnings,sim.warnings.size())
	deaths=sim.deaths;kills=sim.kills
	if sim.objective_dead:
		var objective:Vector2=sim.center(sim.plan["boss"])
		if sim.pos.distance_to(objective)<1.9:sim.interact()
		else:sim.set_click(objective)
		sim.tick(dt,Vector2.ZERO,objective,false,false,false,false)
		return
	route_timer-=dt
	if route_timer<=0 or target.is_empty() or float(target.get("hp",0))<=0:
		route_timer=0.25
		target={}
		var best:float=INF
		for e in sim.enemies:
			if float(e["hp"])<=0:continue
			var distance:float=sim.pos.distance_to(e["pos"])
			if distance<best:best=distance;target=e
		if not target.is_empty():sim.set_click(target["pos"])
	var aim:Vector2=target.get("pos",sim.pos+Vector2.RIGHT)
	var close:bool=sim.pos.distance_to(aim)<2.1
	var primary:bool=close and sim.stamina>20 and sim.primary_cd<=0.01
	var secondary:bool=close and sim.secondary_cd<=0.01 and sim.mana>14 and not primary
	var dodge:bool=false
	for w in sim.warnings:
		if float(w["left"])<0.2 and Vector2(w["pos"]).distance_to(sim.pos)<2.1:dodge=true;break
	if sim.hp<sim.max_hp*0.5:sim.potion(0)
	if close or dodge:actions+=1
	sim.tick(dt,Vector2.ZERO,aim,close and not primary and not secondary,primary,secondary,dodge)

func _process(_delta:float)->void:
	if completed:return
	var now:int=Time.get_ticks_usec()
	var wall:float=float(now-previous_usec)/1000000.0
	previous_usec=now;elapsed+=wall;frame_count+=1
	if mode=="smoke":
		if frame_count>=90:
			completed=true
			print("NATIVE_EXPEDITION_SMOKE_OK")
			get_tree().quit(0)
		return
	if elapsed>2.0:
		samples.append(wall*1000.0)
		max_draw_calls=maxf(max_draw_calls,Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME))
		max_objects=maxf(max_objects,Performance.get_monitor(Performance.RENDER_TOTAL_OBJECTS_IN_FRAME))
		max_static=maxf(max_static,Performance.get_monitor(Performance.MEMORY_STATIC))
		max_video=maxf(max_video,Performance.get_monitor(Performance.RENDER_VIDEO_MEM_USED))
	if elapsed<32.0:return
	completed=true
	samples.sort()
	var sum:float=0
	for x in samples:sum+=x
	var result:Dictionary={"benchmark_version":3,"initial_floor":initial_floor,"last_floor":measured_floor,"challenge_tier":measured_tier,"msaa":get_viewport().msaa_3d,"action_frames":actions,"max_enemies":max_enemies,"max_projectiles":max_projectiles,"max_warnings":max_warnings,"kills":kills,"deaths":deaths,"window_size":str(DisplayServer.window_get_size()),"vsync":DisplayServer.window_get_vsync_mode(),"fps_cap":Engine.max_fps,"seconds_sampled":elapsed-2.0,"frames":samples.size(),"mean_ms":sum/maxi(1,samples.size()),"p95_ms":samples[floori((samples.size()-1)*0.95)] if not samples.is_empty() else 0.0,"p99_ms":samples[floori((samples.size()-1)*0.99)] if not samples.is_empty() else 0.0,"mean_fps":1000.0*samples.size()/maxf(0.001,sum),"draw_calls_max":max_draw_calls,"rendered_objects_max":max_objects,"memory_static_bytes":max_static,"reported_video_bytes":max_video,"os":OS.get_name(),"cpu":OS.get_processor_name(),"gpu":RenderingServer.get_video_adapter_name(),"renderer":RenderingServer.get_current_rendering_method(),"resolution":str(get_viewport().get_visible_rect().size),"seed":12,"note":"Frame timing includes render/presentation; capped FPS and software/virtual adapters must be identified."}
	var dir:String=ProjectSettings.globalize_path("user://benchmarks")
	DirAccess.make_dir_recursive_absolute(dir)
	var path:String=output_path if output_path!="" else dir+"/last.json"
	var file:=FileAccess.open(path,FileAccess.WRITE)
	if file!=null:file.store_string(JSON.stringify(result,"  "));file.close()
	print("NATIVE_BENCHMARK ",JSON.stringify(result))
	get_tree().quit(0 if file!=null and not samples.is_empty() and actions>0 else 1)
