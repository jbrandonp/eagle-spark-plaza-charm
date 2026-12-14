extends Node
## Native local audio director: separate mix buses, pooled positional cues,
## independently adjustable music and SFX, and crossfaded original motifs.
var tracks:Array[AudioStreamPlayer]=[]
var voices:Array[AudioStreamPlayer]=[]
var spatial:Array[AudioStreamPlayer3D]=[]
var clips:Dictionary={}
var cursor:int=0
var cursor3d:int=0
var enabled:bool=false
var sfx_enabled:bool=true
var previous:Dictionary={}
var previous_hp:Dictionary={}
var active_track:int=0
var active_name:String=""
var requested_name:String="veyre"
var fade:float=1
var music_volume:float=0.65
var sfx_volume:float=0.85
var step_distance:float=0
var duck_timer:float=0
var warning_voice:AudioStreamPlayer3D

func ensure_bus(name:String,volume:float)->void:
	var idx:int=AudioServer.get_bus_index(name)
	if idx<0:
		AudioServer.add_bus()
		idx=AudioServer.bus_count-1
		AudioServer.set_bus_name(idx,name)
		AudioServer.set_bus_send(idx,"Master")
	AudioServer.set_bus_volume_db(idx,linear_to_db(maxf(0.001,volume)))
	AudioServer.set_bus_mute(idx,volume<=0.0)

func _ready()->void:
	var cfg:=ConfigFile.new()
	if cfg.load("user://audio.cfg")==OK:
		enabled=bool(cfg.get_value("audio","music",false))
		sfx_enabled=bool(cfg.get_value("audio","sfx",true))
		music_volume=clampf(float(cfg.get_value("audio","music_volume",0.65)),0,1)
		sfx_volume=clampf(float(cfg.get_value("audio","sfx_volume",0.85)),0,1)
	ensure_bus("Music",music_volume)
	ensure_bus("SFX",sfx_volume if sfx_enabled else 0.0)
	install_dynamics()
	for name in ["warning","hit","hurt","loot","dodge","death","descent","boss","step","cast","guard"]:
		clips[name]=load("res://audio/"+name+".wav")
	for i in range(6):
		var player:=AudioStreamPlayer.new()
		player.volume_db=-12;player.bus="SFX"
		add_child(player)
		voices.append(player)
		var positional:=AudioStreamPlayer3D.new()
		positional.bus="SFX";positional.volume_db=-10;positional.unit_size=3;positional.max_distance=18
		add_child(positional)
		spatial.append(positional)
	warning_voice=AudioStreamPlayer3D.new();warning_voice.bus="SFX";warning_voice.volume_db=-5;warning_voice.unit_size=4;warning_voice.max_distance=20;add_child(warning_voice)
	for i in range(2):
		var player:=AudioStreamPlayer.new()
		player.bus="Music";player.volume_db=-60
		add_child(player)
		tracks.append(player)
		player.finished.connect(loop_track.bind(player))
	if enabled:change_track("veyre")

func install_dynamics()->void:
	var master:int=AudioServer.get_bus_index("Master")
	if AudioServer.get_bus_effect_count(master)==0:
		var limiter:=AudioEffectHardLimiter.new();limiter.ceiling_db=-1.0;AudioServer.add_bus_effect(master,limiter)
	var sfx:int=AudioServer.get_bus_index("SFX")
	if AudioServer.get_bus_effect_count(sfx)==0:
		var compressor:=AudioEffectCompressor.new();compressor.threshold=-16.0;compressor.ratio=3.0;compressor.attack_us=1000.0;compressor.release_ms=180.0
		AudioServer.add_bus_effect(sfx,compressor)

func loop_track(player:AudioStreamPlayer)->void:
	if enabled and player==tracks[active_track]:player.play()

func save_settings()->void:
	var cfg:=ConfigFile.new()
	cfg.set_value("audio","music",enabled);cfg.set_value("audio","sfx",sfx_enabled)
	cfg.set_value("audio","music_volume",music_volume);cfg.set_value("audio","sfx_volume",sfx_volume)
	cfg.save("user://audio.cfg")

func toggle_music()->void:
	enabled=not enabled
	if enabled:active_name="";change_track(requested_name)
	else:
		for player in tracks:player.stop()
	save_settings()

func toggle_sfx()->void:
	sfx_enabled=not sfx_enabled
	ensure_bus("SFX",sfx_volume if sfx_enabled else 0.0)
	save_settings()

func set_mix(music_value:float,sfx_value:float)->void:
	music_volume=clampf(music_value,0,1);sfx_volume=clampf(sfx_value,0,1)
	ensure_bus("Music",music_volume);ensure_bus("SFX",sfx_volume if sfx_enabled else 0.0)
	save_settings()

func change_track(name:String)->void:
	requested_name=name
	if not enabled or active_name==name:return
	var next:int=1-active_track
	var player:=tracks[next]
	player.stop()
	player.stream=load("res://audio/"+name+".wav")
	player.volume_db=-60
	player.play()
	active_track=next;active_name=name;fade=0

func _process(dt:float)->void:
	if not enabled or tracks.size()<2:return
	duck_timer=maxf(0,duck_timer-dt)
	var attenuation:float=6.0*clampf(duck_timer/0.35,0,1)
	fade=minf(1,fade+dt/1.5)
	tracks[active_track].volume_db=-14+linear_to_db(maxf(0.001,fade))-attenuation
	tracks[1-active_track].volume_db=-14+linear_to_db(maxf(0.001,1-fade))-attenuation
	if fade>=1 and tracks[1-active_track].playing:tracks[1-active_track].stop()

func set_host_paused(value:bool)->void:
	for player in tracks:player.stream_paused=value
	for player in voices:player.stream_paused=value
	for player in spatial:player.stream_paused=value
	if is_instance_valid(warning_voice):warning_voice.stream_paused=value

func reset_state()->void:
	previous.clear();previous_hp.clear();step_distance=0

func play(name:String)->void:
	if not sfx_enabled or not clips.has(name):return
	var player:=voices[cursor%voices.size()]
	cursor+=1
	player.stop();player.stream=clips[name]
	player.pitch_scale=1.0+0.035*float(cursor%5-2)
	player.play()

func play_at(name:String,at:Vector2)->void:
	if not sfx_enabled or not clips.has(name):return
	if name=="warning":
		duck_timer=0.35
		warning_voice.stop();warning_voice.stream=clips[name];warning_voice.position=Vector3(at.x,0.8,at.y);warning_voice.play()
		return
	var player:=spatial[cursor3d%spatial.size()]
	cursor3d+=1
	player.stop();player.stream=clips[name];player.position=Vector3(at.x,0.8,at.y)
	player.pitch_scale=1.0+0.04*float(cursor3d%5-2)
	player.play()

func observe(sim:RefCounted)->void:
	var current:Dictionary={"floor":sim.floor_index,"hp":sim.hp,"kills":sim.kills,"gold":sim.gold+sim.protected_gold,"drops":sim.inventory.size(),"warnings":sim.warnings.size(),"dodge":sim.dodge_timer,"deaths":sim.deaths,"boss":sim.boss_engaged,"pos":sim.pos,"primary":sim.primary_cd,"secondary":sim.secondary_cd}
	var name:String=["veyre","crypts","ashworks","belfry","flooded","flooded","archive","archive","ashworks","archive"][sim.floor_index-1]
	if sim.boss_engaged and not sim.objective_dead:
		name="tide_warden" if sim.floor_index==6 else "hollow_regent" if sim.floor_index in [8,10] else "sacristan"
	change_track(name)
	var now_hp:Dictionary={}
	var hit_played:bool=false
	for e in sim.enemies:
		var id:int=e["id"]
		now_hp[id]=float(e["hp"])
		if not hit_played and current["floor"]==previous.get("floor",0) and previous_hp.has(id) and float(e["hp"])<float(previous_hp[id])-0.15:
			play_at("hit",e["pos"]);hit_played=true
	previous_hp=now_hp
	if not previous.is_empty():
		if current["floor"]!=previous["floor"]:play("descent");step_distance=0
		else:
			step_distance+=Vector2(current["pos"]).distance_to(previous["pos"])
			if step_distance>1.3:play_at("step",sim.pos);step_distance=0
		if current["hp"]<previous["hp"]-0.1:play("hurt")
		if current["gold"]>previous["gold"] or current["drops"]>previous["drops"]:play("loot")
		if current["warnings"]>previous["warnings"] and not sim.warnings.is_empty():play_at("warning",sim.warnings.back()["pos"])
		if current["dodge"]>previous["dodge"]+0.1:play("dodge")
		if current["primary"]>previous["primary"]+0.05 or current["secondary"]>previous["secondary"]+0.05:play("cast")
		if current["deaths"]>previous["deaths"]:play("death")
		if current["boss"] and not previous["boss"]:play("boss")
	previous=current
