extends Node3D
const Dungeon = preload("res://scripts/sim/dungeon.gd")
const Movement = preload("res://scripts/sim/movement.gd")
var floor_data: Array
var floor_index: int = 1
var plan: Dictionary
var world_root: Node3D
var player: MeshInstance3D
var camera: Camera3D
var hud: Label
var offset: Vector3
var route: Array[Vector2i] = []
var hero_position := Vector3.ZERO

func box(parent: Node3D,size:Vector3,color:Color,pos:Vector3) -> MeshInstance3D:
	var visual := MeshInstance3D.new()
	var mesh := BoxMesh.new()
	mesh.size=size
	visual.mesh=mesh
	var mat := StandardMaterial3D.new()
	mat.albedo_color=color
	visual.material_override=mat
	parent.add_child(visual)
	visual.position=pos
	return visual

func tile_position(tile:Vector2i) -> Vector3:
	return Vector3((tile.x+0.5)*2,0,(tile.y+0.5)*2)

func _ready() -> void:
	floor_data=JSON.parse_string(FileAccess.get_file_as_string("res://data/floors.json"))
	var light := DirectionalLight3D.new()
	light.rotation_degrees=Vector3(-55,-30,0)
	light.light_energy=1.2
	add_child(light)
	var env := WorldEnvironment.new()
	var setting := Environment.new()
	setting.background_mode=Environment.BG_COLOR
	setting.background_color=Color("#15141b")
	setting.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	setting.ambient_light_color=Color("#9799ae")
	setting.ambient_light_energy=0.6
	env.environment=setting
	add_child(env)
	player=box(self,Vector3(0.7,1.3,0.7),Color("#a64c38"),Vector3.ZERO)
	camera=Camera3D.new()
	add_child(camera)
	camera.projection=Camera3D.PROJECTION_ORTHOGONAL
	camera.size=18
	camera.rotation_degrees=Vector3(-52,45,0)
	offset=camera.basis.z*18
	camera.make_current()
	var ui := CanvasLayer.new()
	add_child(ui)
	hud=Label.new()
	hud.position=Vector2(24,24)
	ui.add_child(hud)
	load_floor(1)

func load_floor(index:int) -> void:
	floor_index=index
	plan=Dungeon.generate(Game.run_seed,index,floor_data)
	route.clear()
	if is_instance_valid(world_root):
		remove_child(world_root)
		world_root.queue_free()
	world_root=Node3D.new()
	add_child(world_root)
	var tiles: PackedByteArray=plan["tiles"]
	var floors_mesh := MultiMesh.new()
	floors_mesh.transform_format=MultiMesh.TRANSFORM_3D
	var mesh := BoxMesh.new()
	mesh.size=Vector3(1.96,0.2,1.96)
	floors_mesh.mesh=mesh
	var coords: Array[Vector2i]=[]
	for z in range(Dungeon.SIZE):
		for x in range(Dungeon.SIZE):
			var p:=Vector2i(x,z)
			if Dungeon.walkable(tiles,p):coords.append(p)
	floors_mesh.instance_count=coords.size()
	for i in range(coords.size()):
		floors_mesh.set_instance_transform(i,Transform3D(Basis.IDENTITY,tile_position(coords[i])+Vector3(0,-0.1,0)))
	var instances:=MultiMeshInstance3D.new()
	instances.multimesh=floors_mesh
	var mat:=StandardMaterial3D.new()
	var colors: Array[Color]=[Color("#36373d"),Color("#39323c"),Color("#40312c"),Color("#31323b")]
	mat.albedo_color=colors[index-1]
	instances.material_override=mat
	world_root.add_child(instances)
	for room in plan["rooms"]:
		var color:=Color("#726657")
		if room["kind"]=="boss":color=Color("#a14d3c")
		elif room["kind"]=="shrine":color=Color("#a1a1c9")
		elif room["kind"]=="treasure":color=Color("#cba753")
		box(world_root,Vector3(0.6,0.08,0.6),color,tile_position(room["center"])+Vector3(0,0.05,0))
	hero_position=tile_position(plan["start"])
	player.position=hero_position+Vector3(0,0.65,0)
	camera.position=player.position+offset
	hud.text="%s — exploration native (%d/4)\nZQSD/WASD ou clic sol • F près du marqueur rouge : étage suivant • Échap : Veyre\nLaboratoire de génération : les combats ne sont pas encore reliés."%[floor_data[index-1]["name"],index]

func tile_of(p:Vector3)->Vector2i:
	return Vector2i(floori(p.x/2),floori(p.z/2))

func _physics_process(delta:float)->void:
	var axis:=Vector2(Input.get_axis("move_left","move_right"),Input.get_axis("move_back","move_forward"))
	var wish:=Movement.wish(camera.global_transform.basis,axis)
	if wish.length()>0.01:route.clear()
	elif not route.is_empty():
		var target:=tile_position(route[0])
		if hero_position.distance_to(target)<0.12:route.pop_front()
		else:wish=(target-hero_position).normalized()
	var next:=hero_position+wish*4.4*delta
	var tiles:PackedByteArray=plan["tiles"]
	if Dungeon.walkable(tiles,tile_of(next)):hero_position=next
	player.position=hero_position+Vector3(0,0.65,0)
	camera.position=camera.position.lerp(player.position+offset,1.0-exp(-delta/0.12))
	if Input.is_action_just_pressed("interact") and hero_position.distance_to(tile_position(plan["boss"]))<2.0:
		if floor_index<4:load_floor(floor_index+1)
		else:get_tree().change_scene_to_file("res://scenes/town.tscn")
	if Input.is_action_just_pressed("pause"):get_tree().change_scene_to_file("res://scenes/town.tscn")

func _unhandled_input(event:InputEvent)->void:
	if event is InputEventMouseButton and event.pressed and event.button_index==MOUSE_BUTTON_LEFT:
		var origin:=camera.project_ray_origin(event.position)
		var direction:=camera.project_ray_normal(event.position)
		if absf(direction.y)>0.001:
			var point:=origin+direction*(-origin.y/direction.y)
			route=Dungeon.astar(plan["tiles"],tile_of(hero_position),tile_of(point))
