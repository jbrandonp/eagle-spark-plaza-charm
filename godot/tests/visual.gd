extends SceneTree
## Software-rendering acceptance smoke, not a real GPU benchmark.
func _initialize()->void:
	call_deferred("capture")
func capture()->void:
	var dir:String=ProjectSettings.globalize_path("res://../qa-artifacts/native-screens")
	DirAccess.make_dir_recursive_absolute(dir)
	var code:int=change_scene_to_file("res://scenes/expedition.tscn")
	if code!=OK:quit(1);return
	for i in range(30):await process_frame
	var scene:Node=current_scene
	if scene==null:quit(1);return
	var image:=root.get_texture().get_image()
	if image==null or image.is_empty():quit(1);return
	if image.save_png(dir+"/expedition.png")!=OK:quit(1);return
	scene.menu_action("talents")
	for i in range(8):await process_frame
	image=root.get_texture().get_image()
	if image.save_png(dir+"/talents.png")!=OK:quit(1);return
	scene.menu_action("talents")
	scene.menu_action("bag")
	for i in range(8):await process_frame
	image=root.get_texture().get_image()
	if image.save_png(dir+"/inventory.png")!=OK:quit(1);return
	scene.menu_action("bag")
	scene.menu_action("map")
	for i in range(8):await process_frame
	image=root.get_texture().get_image()
	if image.save_png(dir+"/map.png")!=OK:quit(1);return
	scene.menu_action("map")
	scene.menu_action("journal")
	for i in range(8):await process_frame
	image=root.get_texture().get_image()
	if image.save_png(dir+"/journal.png")!=OK:quit(1);return
	# A single controlled lighting setup for reviewing silhouettes and skinned rigs.
	scene.queue_free()
	await process_frame
	var stage:=Node3D.new()
	root.add_child(stage)
	var camera:=Camera3D.new()
	stage.add_child(camera)
	camera.projection=Camera3D.PROJECTION_ORTHOGONAL
	camera.size=18.0
	camera.position=Vector3(0,10,15)
	camera.look_at(Vector3(0,0.8,0))
	camera.make_current()
	var light:=DirectionalLight3D.new()
	stage.add_child(light)
	light.rotation_degrees=Vector3(-45,-25,0)
	light.light_energy=1.5
	var world:=WorldEnvironment.new()
	var env:=Environment.new()
	env.background_mode=Environment.BG_COLOR
	env.background_color=Color("#15141b")
	env.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color=Color("#c6c6d8")
	env.ambient_light_energy=0.8
	world.environment=env
	stage.add_child(world)
	var roles:Array=["ashen","lector","nightwire","bone_thrall","crypt_bat","ash_cultist","grave_brute","mournful_sacristan","drowned","brine_oracle","tide_warden","name_eater","hollow_regent","vigile","ink_wraith","iron_archivist"]
	var actors:Array[Node3D]=[]
	const Actor=preload("res://scripts/actor_visual.gd")
	for i in range(roles.size()):
		var actor:=Actor.new()
		stage.add_child(actor)
		actor.position=Vector3((i%5-2)*2.65,0,(floori(float(i)/5.0)-1)*3.2)
		actor.configure(roles[i])
		if actor.rig==null or actor.rig.get_bone_count()!=(3 if roles[i]=="crypt_bat" else 15):quit(1);return
		actors.append(actor)
		var label:=Label3D.new()
		label.text=roles[i].replace("_"," ")
		label.font_size=28;label.pixel_size=0.009
		label.billboard=BaseMaterial3D.BILLBOARD_ENABLED
		stage.add_child(label)
		label.position=actor.position+Vector3(0,2.1,0)
	for i in range(30):await process_frame
	image=root.get_texture().get_image()
	if image.save_png(dir+"/character-atlas.png")!=OK:quit(1);return
	for i in range(20):
		for actor in actors:actor.animate(1.0/60.0,true,0.75)
		await process_frame
	image=root.get_texture().get_image()
	if image.save_png(dir+"/character-combat-atlas.png")!=OK:quit(1);return
	print("VISUAL smoke: seven rendered screenshots; 16 rig checks")
	quit(0)
