extends Node3D
## Primitive Session 0 movement scene, no final assets.
const Movement = preload("res://scripts/sim/movement.gd")
var player: CharacterBody3D
var camera: Camera3D
var camera_offset: Vector3
var balance: Dictionary
var speed: float

func _ready() -> void:
	balance = JSON.parse_string(FileAccess.get_file_as_string("res://data/balance.json"))
	var classes: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://data/classes.json"))
	speed = float(classes["ashen"]["move"])
	var c: Dictionary = balance["camera"]
	var env := WorldEnvironment.new()
	var environment := Environment.new()
	environment.background_mode = Environment.BG_COLOR
	environment.background_color = Color("#171419")
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.ambient_light_color = Color("#a2a3ae")
	environment.ambient_light_energy = 0.65
	env.environment = environment
	add_child(env)
	var light := DirectionalLight3D.new()
	light.rotation_degrees = Vector3(-55, -30, 0)
	light.light_energy = 1.2
	light.shadow_enabled = true
	add_child(light)
	var ground := StaticBody3D.new()
	add_child(ground)
	ground.position.y = -0.25
	_add_box(ground, Vector3(30, 0.5, 30), Color("#353136"))
	player = CharacterBody3D.new()
	add_child(player)
	player.position = Vector3(0, 0.6, 0)
	_add_box(player, Vector3(0.7, 1.2, 0.7), Color("#a64c38"))
	camera = Camera3D.new()
	add_child(camera)
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.size = float(c["size"])
	camera.rotation_degrees = Vector3(float(c["pitch"]), float(c["yaw"]), 0)
	camera_offset = camera.basis.z * float(c["distance"])
	camera.position = player.position + camera_offset
	camera.make_current()
	for p in [Vector3(-6, 0.5, -4), Vector3(4, 0.5, -6), Vector3(6, 0.5, 5)]:
		var marker := StaticBody3D.new()
		add_child(marker)
		marker.position = p
		_add_box(marker, Vector3(1, 1, 1), Color("#585158"))
	var ui := CanvasLayer.new()
	add_child(ui)
	var label := Label.new()
	label.text = "Veyre — prototype 3D | ZQSD / WASD / flèches | F : combat | G : exploration | N : expédition | 1/2/3 : classe | F9 : reprendre"
	label.position = Vector2(24, 24)
	ui.add_child(label)

func _add_box(body: CollisionObject3D, size: Vector3, color: Color) -> void:
	var mesh := BoxMesh.new()
	mesh.size = size
	var visual := MeshInstance3D.new()
	visual.mesh = mesh
	var material := StandardMaterial3D.new()
	material.albedo_color = color
	visual.material_override = material
	body.add_child(visual)
	var shape := BoxShape3D.new()
	shape.size = size
	var collider := CollisionShape3D.new()
	collider.shape = shape
	body.add_child(collider)

func _physics_process(delta: float) -> void:
	if Input.is_action_just_pressed("potion_1"):Game.class_id=&"ashen"
	if Input.is_action_just_pressed("potion_2"):Game.class_id=&"lector"
	if Input.is_physical_key_pressed(KEY_3):Game.class_id=&"nightwire"
	if Input.is_action_just_pressed("load") and not SaveManager.read_slot().is_empty():
		Game.resume_requested=true
		get_tree().change_scene_to_file("res://scenes/expedition.tscn")
		return
	if Input.is_action_just_pressed("lab_expedition"):
		Game.resume_requested=false
		get_tree().change_scene_to_file("res://scenes/expedition.tscn")
		return
	if Input.is_action_just_pressed("lab_dungeon"):
		get_tree().change_scene_to_file("res://scenes/dungeon_lab.tscn")
		return
	if Input.is_action_just_pressed("interact"):
		get_tree().change_scene_to_file("res://scenes/combat_lab.tscn")
		return
	var axis := Vector2(Input.get_axis("move_left", "move_right"), Input.get_axis("move_back", "move_forward"))
	var direction: Vector3 = Movement.wish(camera.global_transform.basis, axis)
	player.velocity = direction * speed
	player.move_and_slide()
	player.position.x = clampf(player.position.x, -14.0, 14.0)
	player.position.z = clampf(player.position.z, -14.0, 14.0)
	var follow: float = float(balance["camera"]["follow_seconds"])
	camera.position = camera.position.lerp(player.position + camera_offset, 1.0 - exp(-delta / follow))

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.pressed:
		var c: Dictionary = balance["camera"]
		if event.button_index == MOUSE_BUTTON_WHEEL_UP:
			camera.size = clampf(camera.size - 1.0, float(c["zoom_min"]), float(c["zoom_max"]))
		elif event.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			camera.size = clampf(camera.size + 1.0, float(c["zoom_min"]), float(c["zoom_max"]))
