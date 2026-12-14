extends Node
var music:AudioStreamPlayer
var voices:Array[AudioStreamPlayer]=[]
var clips:Dictionary={}
var cursor:int=0
var enabled:bool=true
var previous:Dictionary={}

func _ready()->void:
	for name in ["warning","hit","hurt","loot","dodge","death","descent","boss"]:
		clips[name]=load("res://audio/"+name+".wav")
	for i in range(6):
		var player:=AudioStreamPlayer.new()
		player.volume_db=-12
		add_child(player)
		voices.append(player)
	music=AudioStreamPlayer.new()
	music.stream=load("res://audio/veyre.wav")
	music.volume_db=-22
	add_child(music)
	music.finished.connect(func():if enabled and music.playing==false:music.play())

func toggle_music()->void:
	if music.playing:
		enabled=false
		music.stop()
	else:
		enabled=true
		music.play()

func reset_state()->void:
	previous.clear()

func play(name:String)->void:
	if not clips.has(name):return
	var player:=voices[cursor%voices.size()]
	cursor+=1
	player.stop()
	player.stream=clips[name]
	player.play()

func observe(sim:RefCounted)->void:
	var current:Dictionary={"floor":sim.floor_index,"hp":sim.hp,"kills":sim.kills,"gold":sim.gold,"drops":sim.inventory.size(),"warnings":sim.warnings.size(),"dodge":sim.dodge_timer,"deaths":sim.deaths,"boss":sim.boss_engaged}
	if not previous.is_empty():
		if current["floor"]!=previous["floor"]:play("descent")
		if current["hp"]<previous["hp"]-0.1:play("hurt")
		if current["kills"]>previous["kills"]:play("hit")
		if current["gold"]>previous["gold"] or current["drops"]>previous["drops"]:play("loot")
		if current["warnings"]>previous["warnings"]:play("warning")
		if current["dodge"]>previous["dodge"]+0.1:play("dodge")
		if current["deaths"]>previous["deaths"]:play("death")
		if current["boss"] and not previous["boss"]:play("boss")
	previous=current
