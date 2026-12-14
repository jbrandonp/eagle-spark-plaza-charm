extends Node3D
const Arena = preload("res://scripts/sim/arena.gd")
const Movement = preload("res://scripts/sim/movement.gd")
var sim: RefCounted
var hero: MeshInstance3D
var enemy: MeshInstance3D
var warning: MeshInstance3D
var camera: Camera3D
var hud: Label

func data(path: String) -> Dictionary:
	return JSON.parse_string(FileAccess.get_file_as_string("res://data/" + path + ".json"))

func figure(size: Vector3, color: Color) -> MeshInstance3D:
	var visual := MeshInstance3D.new()
	var mesh := BoxMesh.new()
	mesh.size = size
	visual.mesh = mesh
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	visual.material_override = mat
	add_child(visual)
	return visual

func _ready() -> void:
	sim = Arena.new(data("arena"),data("balance"),data("design_v3"),data("classes"),String(Game.class_id),Game.run_seed)
	var floor_mesh := figure(Vector3(14,0.2,14),Color("#353136"))
	floor_mesh.position.y = -0.1
	hero = figure(Vector3(0.7,1.3,0.7),Color("#a64c38"))
	enemy = figure(Vector3(0.8,1.4,0.8),Color("#cbbba4"))
	warning = MeshInstance3D.new()
	var disc := CylinderMesh.new()
	disc.top_radius = 1.35
	disc.bottom_radius = 1.35
	disc.height = 0.02
	warning.mesh = disc
	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.albedo_color = Color("#d44e42")
	warning.material_override = mat
	add_child(warning)
	var light := DirectionalLight3D.new()
	light.rotation_degrees = Vector3(-55,-30,0)
	add_child(light)
	camera = Camera3D.new()
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.size = 17
	camera.rotation_degrees = Vector3(-52,45,0)
	add_child(camera)
	camera.position = camera.basis.z * 16
	camera.make_current()
	var ui := CanvasLayer.new()
	add_child(ui)
	hud = Label.new()
	hud.position = Vector2(24,24)
	ui.add_child(hud)

func _physics_process(delta: float) -> void:
	var axis := Vector2(Input.get_axis("move_left","move_right"),Input.get_axis("move_back","move_forward"))
	var wish := Movement.wish(camera.global_transform.basis,axis)
	sim.tick(delta,Vector2(wish.x,wish.z),Input.is_action_pressed("basic_attack"),Input.is_action_just_pressed("dodge"))
	hero.position = Vector3(sim.player_pos.x,0.65,sim.player_pos.y)
	enemy.position = Vector3(sim.enemy_pos.x,0.7,sim.enemy_pos.y)
	enemy.visible = sim.enemy_hp > 0
	warning.visible = sim.windup > 0
	warning.position = Vector3(sim.warning_pos.x,0.03,sim.warning_pos.y)
	hud.text = "Laboratoire de combat | Vie %d/%d | Souffle %d | Ennemi %d\nZQSD / WASD • clic gauche près de l'ennemi • Espace esquive\n%s | F : retour à Veyre" % [sim.hp,sim.max_hp,sim.stamina,sim.enemy_hp,sim.outcome]
	if Input.is_action_just_pressed("interact"):
		get_tree().change_scene_to_file("res://scenes/town.tscn")
