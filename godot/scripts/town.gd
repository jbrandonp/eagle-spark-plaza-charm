extends Node3D
## Veyre hub and native game entry.
const Movement = preload("res://scripts/sim/movement.gd")
const WebHost=preload("res://scripts/web_host.gd")
var player: CharacterBody3D
var camera: Camera3D
var camera_offset: Vector3
var balance: Dictionary
var speed: float
var avatar:Node3D
var class_label:Label
var seed_field:LineEdit
var slots:OptionButton
var resume_button:Button
var overwrite:ConfirmationDialog
var transfer:CanvasLayer
var menu_panel:PanelContainer
var class_buttons:Dictionary={}
var new_button:Button
var menu_layout:VBoxContainer

func _ready() -> void:
	WebHost.configure_window(get_window())
	var args:=OS.get_cmdline_user_args()
	if args.has("--benchmark") or args.has("--smoke-expedition"):
		Game.class_id=&"ashen";Game.run_seed=12;Game.resume_requested=false
		call_deferred("open_expedition")
		set_physics_process(false)
		return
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
	var collider:=CollisionShape3D.new();var shape:=BoxShape3D.new();shape.size=Vector3(0.7,1.2,0.7);collider.shape=shape;player.add_child(collider)
	avatar=preload("res://scripts/actor_visual.gd").new();player.add_child(avatar);avatar.position.y=-0.6;avatar.configure(String(Game.class_id))
	camera = Camera3D.new()
	add_child(camera)
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.size = float(c["size"])
	camera.rotation_degrees = Vector3(float(c["pitch"]), float(c["yaw"]), 0)
	camera_offset = camera.basis.z * float(c["distance"])
	camera.position = player.position + camera_offset
	camera.make_current()
	for p in [Vector3(-6, 0, -4), Vector3(4, 0, -6), Vector3(6, 0, 5)]:
		for piece in [[0.15,Vector3(1.7,0.3,1.7),Color("#49404b")],[0.95,Vector3(0.95,1.3,0.95),Color("#514941")],[1.68,Vector3(1.35,0.2,1.35),Color("#806748")],[1.88,Vector3(0.45,0.2,0.45),Color("#a78351")]]:
			var marker:=StaticBody3D.new();add_child(marker);marker.position=p+Vector3(0,float(piece[0]),0)
			_add_box(marker,piece[1],piece[2])
		var glow:=OmniLight3D.new();add_child(glow);glow.position=p+Vector3(0,2.1,0);glow.light_color=Color("#efb66f");glow.light_energy=0.8;glow.omni_range=5
	var ui := CanvasLayer.new()
	add_child(ui)
	var panel:=PanelContainer.new();panel.position=Vector2(45,30);panel.custom_minimum_size=Vector2(465,340);ui.add_child(panel)
	menu_panel=panel
	var menu:=VBoxContainer.new();menu.add_theme_constant_override("separation",10);panel.add_child(menu)
	menu_layout=menu
	var title:=Label.new();title.text="SHADOWS OF THE ABYSS";title.add_theme_font_size_override("font_size",32);menu.add_child(title)
	var subtitle:=Label.new();subtitle.text="VEYRE • LES REGISTRES DES MORTS";subtitle.modulate=Color("#d4af75");menu.add_child(subtitle)
	class_label=Label.new();menu.add_child(class_label);select_class(String(Game.class_id))
	for pair in [["ashen","Cendrier — force et rempart"],["lector","Liseuse — sceaux et maléfices"],["nightwire","Fil-de-nuit — lame et alchimie"],["vigile","Vigile — masse et givre"]]:
		var button:=Button.new();button.text=pair[1];button.pressed.connect(select_class.bind(pair[0]));menu.add_child(button);class_buttons[pair[0]]=button
	slots=OptionButton.new();menu.add_child(slots)
	for index in range(SaveManager.SLOT_COUNT):
		var slot:Dictionary=SaveManager.slot_summary(index)
		var summary:String="%s • niveau %d • étage %d"%[slot["class"],slot["level"],slot["floor"]] if slot["occupied"] else "Vide"
		slots.add_item("Emplacement %d — %s"%[index+1,summary])
	slots.select(SaveManager.active_slot);slots.item_selected.connect(select_slot)
	seed_field=LineEdit.new();seed_field.placeholder_text="Graine facultative (laisser vide = aléatoire)";menu.add_child(seed_field)
	var new_game:=Button.new();new_game.text="Nouvelle expédition";new_game.pressed.connect(new_run);menu.add_child(new_game);new_button=new_game
	resume_button=Button.new();resume_button.text="Reprendre la sauvegarde";resume_button.disabled=SaveManager.read_slot().is_empty();resume_button.pressed.connect(resume_run);menu.add_child(resume_button)
	overwrite=ConfirmationDialog.new();overwrite.title="Remplacer cette expédition ?";overwrite.dialog_text="La nouvelle partie remplacera l’emplacement sélectionné lors de sa sauvegarde.";overwrite.confirmed.connect(confirm_new_run);ui.add_child(overwrite)
	var transfer_button:=Button.new();transfer_button.text="Importer / exporter une sauvegarde";transfer_button.pressed.connect(func():call_deferred("open_transfer"));menu.add_child(transfer_button)
	var controls:=Label.new();controls.text="ZQSD / WASD • N : départ • F9 : reprise\nMobile : commandes tactiles en expédition" if WebHost.is_web() else "ZQSD / WASD • N : départ • F9 : reprise\nF/G : laboratoires de développement";menu.add_child(controls)
	if WebHost.is_web():
		var notice:=Label.new();notice.text="Mode paysage recommandé. Exporte ta sauvegarde avant de changer d’appareil.";notice.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;notice.custom_minimum_size.x=420;menu.add_child(notice)
	var quit_button:=Button.new();quit_button.text="Quitter";quit_button.pressed.connect(func():get_tree().quit());menu.add_child(quit_button)
	quit_button.visible=not WebHost.is_web()
	if WebHost.is_web():
		layout_web_menu()
		get_window().size_changed.connect(layout_web_menu)
	if WebHost.qa_enabled():
		await get_tree().process_frame
		await get_tree().process_frame
		var choices:Dictionary={}
		for id in class_buttons:choices[id]=WebHost.normalized_center(class_buttons[id])
		WebHost.qa_report({"scene":"town","new_game":WebHost.normalized_center(new_game),"resume":WebHost.normalized_center(resume_button),"resume_available":not resume_button.disabled,"classes":choices})

func layout_web_menu()->void:
	if not is_instance_valid(menu_panel):return
	var portrait:bool=get_window().size.y>get_window().size.x
	# Title only: fewer logical pixels make text and hit targets readable on phones.
	# The expedition restores its own logical viewport on entry.
	var target:=Vector2i(600,1000) if portrait else Vector2i(1280,720)
	if get_window().content_scale_size!=target:get_window().content_scale_size=target
	var size:Vector2=get_viewport().get_visible_rect().size
	menu_panel.custom_minimum_size=Vector2(minf(size.x-24,580 if portrait else 465),0)
	menu_panel.position=Vector2((size.x-menu_panel.custom_minimum_size.x)*0.5 if portrait else 30,12)
	menu_layout.add_theme_constant_override("separation",10 if portrait else 5)
	for node in menu_layout.get_children():
		if node is Button or node is OptionButton or node is LineEdit:
			node.custom_minimum_size.y=68 if portrait else 40 if WebHost.touch_available() else 0
			node.add_theme_font_size_override("font_size",24 if portrait else 18)
			node.size_flags_vertical=Control.SIZE_EXPAND_FILL if portrait and node.visible else Control.SIZE_FILL
		elif node is Label:
			node.add_theme_font_size_override("font_size",28 if portrait and node==menu_layout.get_child(0) else 21 if portrait else 16)
			node.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
			node.custom_minimum_size.x=0
	menu_panel.size=Vector2(menu_panel.custom_minimum_size.x,maxf(0,size.y-24) if portrait else 0)

func select_class(id:String)->void:
	Game.class_id=StringName(id)
	if avatar!=null:avatar.configure(id)
	if class_label!=null:class_label.text="Classe sélectionnée : "+str({"ashen":"Cendrier","lector":"Liseuse","nightwire":"Fil-de-nuit","vigile":"Vigile"}[id])

func open_transfer()->void:
	if is_instance_valid(transfer):return
	transfer=preload("res://scripts/save_transfer.gd").new();add_child(transfer)
	transfer.imported.connect(refresh_slots)
	transfer.configure(SaveManager.export_slot(),true)

func refresh_slots()->void:
	for index in range(SaveManager.SLOT_COUNT):
		var slot:Dictionary=SaveManager.slot_summary(index)
		var summary:String="%s • niveau %d • étage %d"%[slot["class"],slot["level"],slot["floor"]] if slot["occupied"] else "Vide"
		slots.set_item_text(index,"Emplacement %d — %s"%[index+1,summary])
	resume_button.disabled=SaveManager.read_slot().is_empty()

func select_slot(index:int)->void:
	SaveManager.select_slot(index)
	resume_button.disabled=SaveManager.read_slot().is_empty()

func new_run()->void:
	if not SaveManager.read_slot().is_empty():overwrite.popup_centered();return
	confirm_new_run()

func confirm_new_run()->void:
	var input:String=seed_field.text.strip_edges() if seed_field!=null else ""
	Game.run_seed=input.to_int() if input.is_valid_int() else randi_range(1,2147483647)
	Game.resume_requested=false
	open_expedition()

func resume_run()->void:
	Game.resume_requested=true
	open_expedition()

func open_expedition()->void:
	get_tree().change_scene_to_file("res://scenes/expedition.tscn")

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
	if is_instance_valid(transfer) or (is_instance_valid(seed_field) and seed_field.has_focus()):return
	if Input.is_action_just_pressed("potion_1"):select_class("ashen")
	if Input.is_action_just_pressed("potion_2"):select_class("lector")
	if Input.is_physical_key_pressed(KEY_3) and Game.class_id!=&"nightwire":select_class("nightwire")
	if Input.is_physical_key_pressed(KEY_4) and Game.class_id!=&"vigile":select_class("vigile")
	if Input.is_action_just_pressed("load") and not SaveManager.read_slot().is_empty():
		resume_run()
		return
	if Input.is_action_just_pressed("lab_expedition"):
		new_run()
		return
	if not WebHost.is_web() and Input.is_action_just_pressed("lab_dungeon"):
		get_tree().change_scene_to_file("res://scenes/dungeon_lab.tscn")
		return
	if not WebHost.is_web() and Input.is_action_just_pressed("interact"):
		get_tree().change_scene_to_file("res://scenes/combat_lab.tscn")
		return
	var axis := Vector2(Input.get_axis("move_left", "move_right"), Input.get_axis("move_back", "move_forward"))
	var direction: Vector3 = Movement.wish(camera.global_transform.basis, axis)
	player.velocity = direction * speed
	player.move_and_slide()
	if direction.length()>0.05:avatar.rotation.y=atan2(-direction.x,-direction.z)
	avatar.animate(delta,direction.length()>0.05,0.0)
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
