extends Node3D
const Expedition = preload("res://scripts/sim/expedition.gd")
const Movement = preload("res://scripts/sim/movement.gd")
const Dungeon = preload("res://scripts/sim/dungeon.gd")
const AudioDirector = preload("res://scripts/audio_director.gd")
const ActorVisual=preload("res://scripts/actor_visual.gd")
const ArtDirector=preload("res://scripts/art_director.gd")
var sim: RefCounted
var world_root:Node3D
var player:Node3D
var camera:Camera3D
var camera_offset:Vector3
var hud:Label
var status:Label
var visual_floor:int=0
var enemy_pool:Array[Node3D]=[]
var line_warning:BoxMesh
var circle_warning:CylinderMesh
var previous_player:=Vector3.ZERO
var visual_enemy_hp:Dictionary={}
var visual_player_hp:float=-1
var visual_dt:float=0.016
var warning_pool:Array[MeshInstance3D]=[]
var shot_pool:Array[MeshInstance3D]=[]
var drop_pool:Array[MeshInstance3D]=[]
var zone_pool:Array[MeshInstance3D]=[]
var enemy_labels:Array[Label3D]=[]
var lore_pool:Array[MeshInstance3D]=[]
var audio:Node
var vfx:Node3D
var benchmark_driver:Node
const Presentation=preload("res://scripts/presentation_settings.gd")
const WebHost=preload("res://scripts/web_host.gd")
var touch_controls:Node2D
var web_qa_clock:float=0.0
var web_qa_buttons:Dictionary={}
var transfer:CanvasLayer
var pause_panel:PanelContainer
var pause_overlay:Control
var paused_run:bool=false
var was_hidden:bool=false
var toolbar:Container
var skills_scroll:ScrollContainer
var inventory_scroll:ScrollContainer
var presentation:Dictionary={}
var settings_panel:PanelContainer
var camera_impulse:float=0.0
var visual_clock:float=0.0
var animation_tick:int=0
var skills_panel:PanelContainer
var skill_list:VBoxContainer
var shrine_view:MeshInstance3D
var chest_view:MeshInstance3D
var bag_panel:PanelContainer
var bag_list:VBoxContainer
var map_panel:Control
var journal_panel:PanelContainer
var journal_text:RichTextLabel
var autosave_timer:float=0
var aim:=Vector2.ZERO
var enemy_colors:Dictionary={"bone_thrall":"#cbbba4","crypt_bat":"#6d5a78","ash_cultist":"#a25639","grave_brute":"#72614f","mournful_sacristan":"#b58d57"}

func data(name:String)->Variant:
	return JSON.parse_string(FileAccess.get_file_as_string("res://data/"+name+".json"))

func figure(parent:Node3D,mesh:Mesh,color:Color,unshaded:bool=false)->MeshInstance3D:
	var visual:=MeshInstance3D.new()
	visual.mesh=mesh
	var mat:=StandardMaterial3D.new()
	mat.albedo_color=color
	if unshaded:mat.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	visual.material_override=mat
	parent.add_child(visual)
	return visual

func box(parent:Node3D,size:Vector3,color:Color)->MeshInstance3D:
	var mesh:=BoxMesh.new()
	mesh.size=size
	return figure(parent,mesh,color)

func _ready()->void:
	WebHost.configure_window(get_window())
	sim=Expedition.new(data("campaign"),data("balance"),data("design_v3"),data("classes"),data("floors"),String(Game.class_id),Game.run_seed)
	sim.lore_data=data("lore")
	sim.story=data("story")
	sim.message=sim.story["intro"]
	sim.place_lore()
	audio=AudioDirector.new()
	add_child(audio)
	vfx=preload("res://scripts/impact_vfx.gd").new();add_child(vfx)
	presentation=Presentation.load_options()
	if OS.get_cmdline_user_args().has("--benchmark"):
		presentation=Presentation.DEFAULTS.duplicate()
		for arg in OS.get_cmdline_user_args():
			if arg.begins_with("--benchmark-quality="):presentation["quality"]=clampi(int(arg.trim_prefix("--benchmark-quality=")),0,2)
	apply_presentation()
	var env:=WorldEnvironment.new()
	var setting:=Environment.new()
	setting.background_mode=Environment.BG_COLOR
	setting.background_color=Color("#15141b")
	setting.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	setting.ambient_light_color=Color("#a3a6bf")
	setting.ambient_light_energy=0.65
	env.environment=setting
	add_child(env)
	var light:=DirectionalLight3D.new()
	light.rotation_degrees=Vector3(-55,-30,0)
	light.light_energy=1.2
	add_child(light)
	var colors:Dictionary={"ashen":"#a64c38","lector":"#5288a4","nightwire":"#557f61"}
	player=ActorVisual.new()
	add_child(player)
	player.configure(sim.class_id)
	camera=Camera3D.new()
	add_child(camera)
	camera.projection=Camera3D.PROJECTION_ORTHOGONAL
	camera.size=18
	camera.rotation_degrees=Vector3(-52,45,0)
	camera_offset=camera.basis.z*18
	camera.make_current()
	for i in range(40):
		var actor:=ActorVisual.new()
		add_child(actor)
		enemy_pool.append(actor)
		var label:=Label3D.new()
		label.billboard=BaseMaterial3D.BILLBOARD_ENABLED
		label.font_size=28
		label.pixel_size=0.005
		label.outline_size=5
		add_child(label)
		enemy_labels.append(label)
		drop_pool.append(box(self,Vector3(0.3,0.3,0.3),Color("#d4a017")))
	circle_warning=CylinderMesh.new()
	circle_warning.top_radius=1;circle_warning.bottom_radius=1;circle_warning.height=0.025
	line_warning=BoxMesh.new();line_warning.size=Vector3(1,0.025,1)
	for i in range(24):warning_pool.append(figure(self,circle_warning,Color("#dc5148"),true))
	for i in range(32):
		var sphere:=SphereMesh.new()
		sphere.radius=0.15
		sphere.height=0.3
		shot_pool.append(figure(self,sphere,Color("#f29f65"),true))
	for i in range(12):
		var disc:=CylinderMesh.new()
		disc.top_radius=1
		disc.bottom_radius=1
		disc.height=0.02
		zone_pool.append(figure(self,disc,Color("#9c5730"),true))
	for i in range(3):lore_pool.append(box(self,Vector3(0.55,0.65,0.25),Color("#c3b9a2")))
	var ui:=CanvasLayer.new()
	add_child(ui)
	hud=Label.new()
	hud.position=Vector2(24,20)
	hud.add_theme_font_size_override("font_size",22)
	ui.add_child(hud)
	status=Label.new()
	status.position=Vector2(24,126)
	ui.add_child(status)
	var actions:Container=HFlowContainer.new() if WebHost.is_web() else HBoxContainer.new()
	toolbar=actions
	actions.position=Vector2(24,200)
	if WebHost.is_web():actions.size.x=1200
	ui.add_child(actions)
	for action in [["Équiper le meilleur","equip"],["+ Sort 1","primary"],["+ Sort 2","secondary"],["Serment du fer","vow"],["Sauver","save"],["Charger","load"],["Musique","music"],["SFX","sfx"],["Talents","talents"],["Sac","bag"],["Carte","map"],["Journal","journal"],["Suite / Épreuve","continue"],["Acte IV","epilogue"],["Options","settings"],["Pause","pause"]]:
		var button:=Button.new()
		button.text=action[0]
		button.pressed.connect(menu_action.bind(action[1]))
		actions.add_child(button)
		if WebHost.qa_enabled():web_qa_buttons[action[1]]=button
	skills_panel=PanelContainer.new()
	skills_panel.position=Vector2(24,245)
	ui.add_child(skills_panel)
	var scroll:=ScrollContainer.new();skills_scroll=scroll
	scroll.custom_minimum_size=Vector2(550,340)
	skills_panel.add_child(scroll)
	skill_list=VBoxContainer.new()
	skill_list.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	scroll.add_child(skill_list)
	skills_panel.hide()
	bag_panel=PanelContainer.new()
	bag_panel.position=Vector2(24,245)
	ui.add_child(bag_panel)
	var bag_scroll:=ScrollContainer.new();inventory_scroll=bag_scroll
	bag_scroll.custom_minimum_size=Vector2(660,500)
	bag_panel.add_child(bag_scroll)
	bag_list=VBoxContainer.new()
	bag_scroll.add_child(bag_list)
	bag_panel.hide()
	map_panel=preload("res://scripts/map_view.gd").new()
	map_panel.sim=sim
	map_panel.position=Vector2(maxf(24,get_viewport().get_visible_rect().size.x-500),40) if WebHost.is_web() else Vector2(1300,40)
	map_panel.size=Vector2(480,480)
	ui.add_child(map_panel)
	map_panel.hide()
	journal_panel=PanelContainer.new()
	journal_panel.position=Vector2(24,245)
	ui.add_child(journal_panel)
	journal_text=RichTextLabel.new()
	journal_text.custom_minimum_size=Vector2(740,500)
	journal_text.bbcode_enabled=false
	journal_panel.add_child(journal_text)
	journal_panel.hide()
	build_settings(ui)
	build_pause(ui)
	if WebHost.is_web():
		layout_web_ui()
		get_window().size_changed.connect(layout_web_ui)
		if WebHost.touch_available():
			touch_controls=preload("res://scripts/touch_controls.gd").new();ui.add_child(touch_controls)
	if Game.resume_requested:
		Game.resume_requested=false
		load_run()
	rebuild_floor()
	update_visuals()
	var args:=OS.get_cmdline_user_args()
	if args.has("--benchmark") or args.has("--smoke-expedition"):
		if args.has("--benchmark"):
			for arg in args:
				if arg.begins_with("--benchmark-tier="):
					sim.load_extension();sim.challenge_tier=clampi(int(arg.trim_prefix("--benchmark-tier=")),1,20);sim.load_floor(8);rebuild_floor()
		benchmark_driver=preload("res://scripts/benchmark_driver.gd").new();add_child(benchmark_driver)

func layout_web_ui()->void:
	if not is_instance_valid(toolbar):return
	WebHost.configure_window(get_window())
	var size:Vector2=get_viewport().get_visible_rect().size
	var portrait:bool=get_window().size.y>get_window().size.x
	var touch:bool=WebHost.touch_available()
	hud.add_theme_font_size_override("font_size",26 if portrait else 22)
	status.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	status.size.x=maxf(320,size.x-48)
	status.add_theme_font_size_override("font_size",22 if portrait else 16)
	toolbar.position.y=260 if portrait else 200
	toolbar.size.x=maxf(480,size.x-48)
	for node in toolbar.get_children():
		if node is Button:
			node.custom_minimum_size.y=64 if portrait and touch else 48 if touch else 0
			node.add_theme_font_size_override("font_size",22 if portrait else 16)
	# Sorting the flow container is deferred; size the panels after its minimum is known.
	call_deferred("layout_web_panels")

func layout_web_panels()->void:
	if not is_instance_valid(toolbar):return
	var size:Vector2=get_viewport().get_visible_rect().size
	var y:float=toolbar.position.y+maxf(toolbar.get_combined_minimum_size().y,toolbar.size.y)+16
	var available:float=maxf(150,size.y-y-16)
	for panel in [skills_panel,bag_panel,journal_panel,settings_panel]:
		panel.position.y=y
		panel.position.x=16
	skills_scroll.custom_minimum_size=Vector2(minf(860 if get_window().size.y>get_window().size.x else 650,size.x-48),minf(560,available))
	inventory_scroll.custom_minimum_size=Vector2(minf(660,size.x-48),minf(500,available))
	journal_text.custom_minimum_size=Vector2(minf(740,size.x-48),minf(500,available))
	map_panel.size=Vector2.ONE*minf(480,minf(size.x-48,available))
	map_panel.position=Vector2(size.x-map_panel.size.x-16,y)

func apply_presentation()->void:
	Presentation.apply(get_viewport(),presentation)
	vfx.effects_enabled=bool(presentation.get("particles",true))
	vfx.particle_budget=[32,64,96][int(presentation.get("quality",1))]

func build_settings(parent:Node)->void:
	settings_panel=PanelContainer.new();settings_panel.position=Vector2(24,245);parent.add_child(settings_panel)
	var layout:=VBoxContainer.new();layout.custom_minimum_size.x=420;settings_panel.add_child(layout)
	var title:=Label.new();title.text="OPTIONS DE PRÉSENTATION";layout.add_child(title)
	for key in ["reduce_motion","particles"]:
		var toggle:=CheckBox.new();toggle.text="Réduire les mouvements de caméra" if key=="reduce_motion" else "Particules d’impact"
		toggle.button_pressed=bool(presentation[key]);layout.add_child(toggle)
		toggle.toggled.connect(func(value:bool):presentation[key]=value;apply_presentation();Presentation.save_options(presentation))
	var quality:=OptionButton.new();layout.add_child(quality)
	for name in ["Économie — sans MSAA","Standard — MSAA 2×","Qualité — MSAA 4×"]:quality.add_item(name)
	quality.select(int(presentation["quality"]))
	quality.item_selected.connect(func(value:int):presentation["quality"]=value;apply_presentation();Presentation.save_options(presentation))
	var close:=Button.new();close.text="Fermer";layout.add_child(close);close.pressed.connect(func():settings_panel.hide())
	settings_panel.hide()

func build_pause(_parent:Node)->void:
	# A separate layer blocks the gameplay toolbar and touch controls during pause.
	# Centre the panel in the actual viewport, including the short embedded stage.
	var layer:=CanvasLayer.new();layer.layer=20;add_child(layer)
	pause_overlay=Control.new();layer.add_child(pause_overlay)
	pause_overlay.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	pause_overlay.mouse_filter=Control.MOUSE_FILTER_STOP
	var backdrop:=ColorRect.new();pause_overlay.add_child(backdrop)
	backdrop.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	backdrop.color=Color("#100d14df");backdrop.mouse_filter=Control.MOUSE_FILTER_IGNORE
	var center:=CenterContainer.new();pause_overlay.add_child(center)
	center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	center.mouse_filter=Control.MOUSE_FILTER_IGNORE
	pause_panel=PanelContainer.new();center.add_child(pause_panel)
	var layout:=VBoxContainer.new();layout.custom_minimum_size.x=600;layout.add_theme_constant_override("separation",16);pause_panel.add_child(layout)
	var title:=Label.new();title.text="EXPÉDITION EN PAUSE";title.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER;title.add_theme_font_size_override("font_size",28);layout.add_child(title)
	var hint:=Label.new();hint.text="Le combat est suspendu. Sauve ou transfère ta partie avant de quitter.";hint.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;layout.add_child(hint)
	for pair in [["Reprendre","resume"],["Exporter la sauvegarde","transfer"],["Sauver et retourner au titre","title"]]:
		var button:=Button.new();button.text=pair[0];button.custom_minimum_size.y=100;button.add_theme_font_size_override("font_size",26);layout.add_child(button);button.pressed.connect(menu_action.bind(pair[1]))
		if WebHost.qa_enabled():web_qa_buttons[pair[1]]=button
	pause_overlay.hide()

func set_run_paused(value:bool)->void:
	paused_run=value
	pause_overlay.visible=value
	if value:
		for panel in [skills_panel,bag_panel,journal_panel,settings_panel,map_panel]:panel.hide()
		sim.has_goal=false;sim.target_id=-1;sim.route.clear()
		if touch_controls!=null:touch_controls.set_active(false)
		audio.set_host_paused(true)
	else:audio.set_host_paused(false)

func open_transfer()->void:
	if is_instance_valid(transfer) or sim.outcome=="dead":return
	transfer=preload("res://scripts/save_transfer.gd").new();add_child(transfer)
	transfer.configure(SaveManager.encode(sim.snapshot()),false,preload("res://scripts/sim/portable.gd").export_run(sim))

func menu_action(action:String)->void:
	if is_instance_valid(transfer):return
	if paused_run and action not in ["resume","transfer","title","pause"]:return
	if action!="settings" and is_instance_valid(settings_panel):settings_panel.hide()
	match action:
		"pause":set_run_paused(not paused_run)
		"resume":set_run_paused(false)
		"transfer":call_deferred("open_transfer")
		"title":
			if sim.outcome!="dead" and not save_run():return
			get_tree().change_scene_to_file("res://scenes/town.tscn")
		"settings":
			settings_panel.visible=not settings_panel.visible
			bag_panel.hide();skills_panel.hide();journal_panel.hide()
		"continue":
			if sim.continue_campaign() or sim.start_challenge():rebuild_floor();audio.reset_state();save_run(false)
		"epilogue":
			if sim.continue_epilogue():rebuild_floor();audio.reset_state();save_run(false)
			else:sim.message="Acte IV : disponible après la première victoire sur le Régent creux."
		"equip":sim.equip_best()
		"primary":sim.upgrade(true)
		"secondary":sim.upgrade(false)
		"vow":
			if sim.floor_kills==0 and sim.pos.distance_to(Expedition.center(sim.plan["start"]))<2.5:sim.vow=not sim.vow
		"save":save_run()
		"load":load_run()
		"music":audio.toggle_music()
		"sfx":audio.toggle_sfx()
		"journal":
			journal_panel.visible=not journal_panel.visible
			bag_panel.hide();skills_panel.hide()
			if journal_panel.visible:refresh_journal()
		"bag":
			journal_panel.hide()
			bag_panel.visible=not bag_panel.visible
			skills_panel.hide()
			if bag_panel.visible:refresh_bag()
		"map":map_panel.visible=not map_panel.visible
		"talents":
			bag_panel.hide();journal_panel.hide()
			skills_panel.visible=not skills_panel.visible
			if skills_panel.visible:refresh_skills()

func bag_label(line:String)->void:
	var label:=Label.new()
	label.text=line
	bag_list.add_child(label)

func bag_button(parent:Node,text:String,callback:Callable)->void:
	var button:=Button.new()
	button.text=text
	button.pressed.connect(callback)
	parent.add_child(button)

func refresh_bag()->void:
	for child in bag_list.get_children():
		bag_list.remove_child(child);child.queue_free()
	bag_label("Or protégé %d | Or porté %d | Attributs %d | Essence %d"%[sim.protected_gold,sim.gold,sim.attribute_points,sim.essence])
	bag_label("Forge et voie avancée : près de l’entrée. Niveau 7, trois rangs dans la branche, 80 or.")
	var spec_row:=HBoxContainer.new()
	bag_list.add_child(spec_row)
	for spec in sim.crafting["specializations"]:
		if spec["classId"]==sim.class_id:bag_button(spec_row,str(spec["name"]),choose_path.bind(spec["id"]))
	bag_label("Voie active : "+str(sim.specialization_def().get("name","Aucune")))
	bag_label("Contrats facultatifs : un par étage, à choisir à l’entrée.")
	if sim.contract_id=="":
		var contracts:=VBoxContainer.new();bag_list.add_child(contracts)
		for id in sim.CONTRACTS:
			var c:Dictionary=sim.CONTRACTS[id]
			bag_button(contracts,"%s — %s (+%d essence)"%[c["name"],c["description"],c["reward"]],choose_contract.bind(id))
	else:
		var c:Dictionary=sim.CONTRACTS[sim.contract_id]
		bag_label("%s : %d/%d%s"%[c["name"],sim.contract_progress(),c["target"]," — reçu" if sim.contract_claimed else ""])
		bag_button(bag_list,"Réclamer le contrat",claim_contract)
	bag_label("Sceaux : 70 or + 12 essence, objets rares/épiques niv. 7+. Bonus à 2 et 3 pièces.")
	for id in Expedition.Relics.SETS:
		bag_label("%s : %d/3"%[Expedition.Relics.SETS[id]["name"],sim.gear["sets"].get(id,0)])
	var attrs:=HBoxContainer.new()
	bag_list.add_child(attrs)
	for key in ["str","dex","int","vit","nrg"]:bag_button(attrs,"%s %d +"%[key,sim.gear["attrs"][key]],allocate_stat.bind(key))
	var shop:=HBoxContainer.new()
	bag_list.add_child(shop)
	bag_button(shop,"Fiole vie",shop_potion.bind(0))
	bag_button(shop,"Fiole mana",shop_potion.bind(1))
	bag_button(shop,"Réinitialiser talents",respec)
	var mix:=HBoxContainer.new();bag_list.add_child(mix)
	for kind in ["Musique","Effets"]:
		var label:=Label.new();label.text=kind;mix.add_child(label)
		var slider:=HSlider.new();slider.min_value=0;slider.max_value=1;slider.step=0.05;slider.custom_minimum_size.x=125
		slider.value=audio.music_volume if kind=="Musique" else audio.sfx_volume
		slider.value_changed.connect(change_mix.bind(kind));mix.add_child(slider)
	bag_label("Équipement — actifs : "+str(sim.gear["active"]))
	for slot in sim.equipment:
		var it:Dictionary=sim.equipment[slot]
		bag_label("%s : %s"%[slot,describe_item(it)])
	bag_label("Sac — vente et marchand près de l'entrée.")
	for i in range(sim.inventory.size()):
		var it:Dictionary=sim.inventory[i]
		var row:=HFlowContainer.new()
		row.custom_minimum_size.x=580
		bag_list.add_child(row)
		var label:=Label.new()
		label.text=describe_item(it)
		label.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;label.custom_minimum_size.x=240
		row.add_child(label)
		bag_button(row,"Équiper",bag_equip.bind(i))
		bag_button(row,"Coffre",bag_stash.bind(i))
		bag_button(row,"Vendre",bag_sell.bind(i))
		if int(it["rarity"])<4:
			bag_button(row,"Recycler",bag_salvage.bind(i))
			if int(it["rarity"])<2:bag_button(row,"Promouvoir",bag_forge.bind(i,"promote"))
			if int(it["rarity"])>0:bag_button(row,"Enchanter 1",bag_forge.bind(i,"enchant"))
			if not it.has("sigil") and int(it["rarity"]) in [2,3] and int(it["ilvl"])>=7 and Expedition.Catalog.by_id(sim.catalog["bases"],it["baseId"])["slot"] in Expedition.Relics.SLOTS:
				for id in Expedition.Relics.SETS:bag_button(row,"Sceau : "+str(Expedition.Relics.SETS[id]["name"]),bag_inscribe.bind(i,id))
	bag_label("Coffre protégé %d/60 (accessible à l’entrée)"%sim.stash.size())
	for i in range(sim.stash.size()):
		var row:=HBoxContainer.new();bag_list.add_child(row)
		var label:=Label.new();label.text=describe_item(sim.stash[i]);row.add_child(label)
		bag_button(row,"Retirer",bag_retrieve.bind(i))

func describe_item(it:Dictionary)->String:
	var result:String=str(it["name"])
	if it.has("sigil"):result+=" ["+str(Expedition.Relics.SETS[it["sigil"]]["name"])+"]"
	for roll in it.get("affixes",[]):
		var a:=Expedition.Catalog.by_id(sim.catalog["affixes"],roll["id"])
		result+=" | %s +%d"%[a["name"],roll["value"]]
	return result

func change_mix(value:float,kind:String)->void:
	if kind=="Musique":audio.set_mix(value,audio.sfx_volume)
	else:audio.set_mix(audio.music_volume,value)

func choose_contract(id:String)->void:
	sim.choose_contract(id);refresh_bag()
func claim_contract()->void:
	sim.claim_contract();refresh_bag()
func bag_inscribe(index:int,id:String)->void:
	sim.inscribe_item(index,id);refresh_bag()
func choose_path(id:String)->void:
	sim.choose_specialization(id);refresh_bag()
func bag_salvage(index:int)->void:
	sim.salvage(index);refresh_bag()
func bag_forge(index:int,operation:String)->void:
	sim.forge_item(index,operation);refresh_bag()
func bag_stash(index:int)->void:
	sim.stash_item(index);refresh_bag()
func bag_retrieve(index:int)->void:
	sim.retrieve_item(index);refresh_bag()
func bag_equip(index:int)->void:
	sim.equip_item(index);refresh_bag()
func bag_sell(index:int)->void:
	sim.sell_item(index);refresh_bag()
func shop_potion(index:int)->void:
	sim.buy_potion(index);refresh_bag()
func allocate_stat(key:String)->void:
	sim.allocate_attribute(key);refresh_bag()
func respec()->void:
	sim.reset_talents();refresh_bag()

func refresh_journal()->void:
	var lines:Array[String]=[str(sim.story["act"]),str(sim.story["intro"]),""]
	for chapter in sim.story["chapters"]:
		if int(chapter["floor"])>sim.floor_index:continue
		lines.append(("[✓] " if sim.completed_chapters.has(int(chapter["floor"])) else "[ ] ")+str(chapter["title"])+" — "+str(chapter["objective"]))
		lines.append(str(chapter["hint"]))
	lines.append("\nFragments : %d / %d"%[sim.lore_seen.size(),sim.lore_data.size()])
	for entry in sim.lore_data:
		if sim.lore_seen.has(entry["id"]):lines.append(str(entry["title"])+" — "+str(entry["body"]))
	lines.append("\nExpédition : %d s | morts %d | dégâts reçus %.0f | esquives %d | fioles %d"%[sim.seconds,sim.deaths,sim.run_damage,sim.run_dodges,sim.run_potions])
	if sim.contract_id!="":
		var c:Dictionary=sim.CONTRACTS[sim.contract_id]
		lines.append("\nContrat : %s — %d/%d"%[c["name"],sim.contract_progress(),c["target"]])
	lines.append("\nBESTIAIRE — créatures vaincues")
	for key in sim.rules["enemies"]:
		if sim.bestiary.has(key):lines.append("%s : %d"%[sim.rules["enemies"][key]["name"],sim.bestiary[key]])
	if sim.bestiary.is_empty():lines.append("Aucune créature recensée.")
	lines.append("\nEXPLOITS")
	var titles:Dictionary={"first_blood":"Premier sang","hundred":"Cent noms rendus","act1":"Le registre ouvert","act3":"La couronne défaite","act4":"Le dernier registre","tier10":"Dans les profondeurs","tier20":"Maître des vestiges"}
	for id in titles:lines.append(("[✓] " if sim.achievements.has(id) else "[ ] ")+titles[id])
	journal_text.text="\n".join(lines)

func refresh_skills()->void:
	for child in skill_list.get_children():
		skill_list.remove_child(child);child.queue_free()
	for s in sim.catalog["skills"]:
		if s["classId"]!=sim.class_id:continue
		var row:=VBoxContainer.new()
		row.add_theme_constant_override("separation",6)
		skill_list.add_child(row)
		var title:=Label.new()
		title.text="%s / %s (%d/%d) niv.%d"%[s["tree"],s["name"],sim.ranks.get(s["id"],0),s["maxRank"],s["unlock"]]
		title.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
		title.add_theme_font_size_override("font_size",24 if WebHost.touch_available() else 20)
		row.add_child(title)
		var description:=Label.new();description.text=s["desc"];description.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;description.add_theme_font_size_override("font_size",20 if WebHost.touch_available() else 16);row.add_child(description)
		var actions:=HFlowContainer.new();row.add_child(actions)
		var learn_button:=Button.new()
		learn_button.text="Apprendre +1"
		learn_button.custom_minimum_size.y=70 if WebHost.touch_available() else 36
		learn_button.disabled=sim.level<int(s["unlock"]) or sim.skill_points<=0 or int(sim.ranks.get(s["id"],0))>=int(s["maxRank"])
		learn_button.pressed.connect(learn_talent.bind(s["id"]))
		actions.add_child(learn_button)
		if s["passive"]=="": 
			for slot in range(2):
				var button:=Button.new()
				button.text="Sort "+str(slot+1)
				button.custom_minimum_size.y=70 if WebHost.touch_available() else 36
				button.disabled=int(sim.ranks.get(s["id"],0))<1 or sim.selected_skills[slot]==s["id"] or sim.selected_skills[1-slot]==s["id"]
				button.pressed.connect(assign_talent.bind(s["id"],slot))
				actions.add_child(button)

func learn_talent(id:String)->void:
	sim.learn(id)
	refresh_skills()

func assign_talent(id:String,slot:int)->void:
	sim.assign_skill(id,slot)
	refresh_skills()

func p3(at:Vector2,y:float=0)->Vector3:
	return Vector3(at.x,y,at.y)

func rebuild_floor()->void:
	vfx.reset()
	visual_enemy_hp.clear();visual_player_hp=-1
	visual_floor=sim.floor_index
	if is_instance_valid(world_root):
		remove_child(world_root)
		world_root.queue_free()
	world_root=Node3D.new()
	add_child(world_root)
	var tiles:PackedByteArray=sim.tiles
	var coords:Array[Vector2i]=[]
	for z in range(Dungeon.SIZE):
		for x in range(Dungeon.SIZE):
			var t:=Vector2i(x,z)
			if Dungeon.walkable(tiles,t):coords.append(t)
	var multimesh:=MultiMesh.new()
	multimesh.transform_format=MultiMesh.TRANSFORM_3D
	var mesh:=BoxMesh.new()
	mesh.size=Vector3(1.96,0.2,1.96)
	multimesh.mesh=mesh
	multimesh.instance_count=coords.size()
	for i in range(coords.size()):
		multimesh.set_instance_transform(i,Transform3D(Basis.IDENTITY,p3(Expedition.center(coords[i]),-0.1)))
	var visual:=MultiMeshInstance3D.new()
	visual.multimesh=multimesh
	var palette:Array[Color]=[Color("#55545a"),Color("#49404b"),Color("#584339"),Color("#3c414e"),Color("#374b50"),Color("#365b60"),Color("#484052"),Color("#594857"),Color("#514b3d"),Color("#383e53")]
	visual.material_override=ArtDirector.stone(palette[visual_floor-1])
	world_root.add_child(visual)
	var walls:=MultiMesh.new()
	walls.transform_format=MultiMesh.TRANSFORM_3D
	var stone:=BoxMesh.new()
	stone.size=Vector3(1.95,0.65,1.95)
	walls.mesh=stone
	var wall_coords:Array[Vector2i]=[]
	for z in range(Dungeon.SIZE):
		for x in range(Dungeon.SIZE):
			var cell:=Vector2i(x,z)
			if Dungeon.walkable(tiles,cell):continue
			for dir in Dungeon.DIRS:
				if Dungeon.walkable(tiles,cell+dir):wall_coords.append(cell);break
	walls.instance_count=wall_coords.size()
	for i in range(wall_coords.size()):walls.set_instance_transform(i,Transform3D(Basis.IDENTITY,p3(Expedition.center(wall_coords[i]),0.325)))
	var wall_view:=MultiMeshInstance3D.new()
	wall_view.multimesh=walls
	wall_view.material_override=ArtDirector.stone(palette[visual_floor-1].darkened(0.4))
	ArtDirector.decorate(world_root,sim.plan["rooms"],palette[visual_floor-1])
	world_root.add_child(wall_view)
	var gate:=box(world_root,Vector3(1.5,0.12,1.5),Color("#a68145"))
	gate.position=p3(Expedition.center(sim.plan["boss"]),0.04)
	shrine_view=box(world_root,Vector3(0.8,1.1,0.8),Color("#7258a2"))
	shrine_view.position=p3(sim.shrine_pos,0.55)
	shrine_view.visible=sim.shrine_kind!="" and not sim.shrine_used
	chest_view=box(world_root,Vector3(1,0.65,0.7),Color("#8c6841"))
	chest_view.position=p3(sim.chest_pos,0.33)
	chest_view.visible=sim.chest_pos!=Vector2.ZERO and not sim.chest_opened
	player.position=p3(sim.pos,0)
	camera.position=player.position+camera_offset

func tint(visual:MeshInstance3D,color:Color)->void:
	var mat:StandardMaterial3D=visual.material_override
	mat.albedo_color=color

func update_visuals()->void:
	animation_tick+=1
	var viewport_size:Vector2=get_viewport().get_visible_rect().size
	var visibility_radius:float=camera.size*maxf(1.0,viewport_size.x/maxf(1.0,viewport_size.y))*0.75+8.0
	var economy:bool=int(presentation.get("quality",1))==0
	player.position=p3(sim.pos,0)
	player.configure(sim.class_id)
	player.rotation.y=atan2(-sim.facing.x,-sim.facing.y)
	if visual_player_hp>=0 and sim.hp<visual_player_hp-0.5:
		player.react_to_hit()
		camera_impulse=minf(0.16,camera_impulse+0.045)
	visual_player_hp=sim.hp
	player.animate(visual_dt,player.position.distance_to(previous_player)>0.015,clampf(sim.windup*3.0,0.0,1.0),sim.dodge_timer>0.15)
	previous_player=player.position
	for i in range(enemy_pool.size()):
		var visual:=enemy_pool[i]
		if i>=sim.enemies.size() or float(sim.enemies[i]["hp"])<=0:
			visual.hide();enemy_labels[i].hide();continue
		var e:Dictionary=sim.enemies[i]
		var distance:float=Vector2(e["pos"]).distance_to(sim.pos)
		if distance>visibility_radius:
			visual.hide();enemy_labels[i].hide();continue
		visual.show()
		visual.configure(String(e["kind"]))
		var next_position:=p3(e["pos"],0)
		var moving:bool=visual.position.distance_to(next_position)>0.015
		visual.position=next_position
		visual.rotation.y=atan2(-float(e["facing"].x),-float(e["facing"].y))
		visual.scale=Vector3.ONE*(1.7 if e["rank"]=="boss" else 1.15 if e["rank"]=="guardian" else 1.0)
		var eid:int=e["id"]
		if visual_enemy_hp.has(eid) and float(e["hp"])<float(visual_enemy_hp[eid])-0.5:visual.react_to_hit()
		visual_enemy_hp[eid]=float(e["hp"])
		var reduced:bool=economy and distance>12.0
		if not reduced or (animation_tick+i)%4==0:
			visual.animate(minf(0.1,visual_dt*(4.0 if reduced else 1.0)),moving,clampf(float(e["recover"])*2,0,1))
		if distance<7.5:
			var label:=enemy_labels[i]
			label.visible=true
			label.position=visual.position+Vector3(0,1.9*visual.scale.y,0)
			var label_text:String="%s %s %d/%d"%[sim.rules["enemies"][e["kind"]]["name"],e.get("affix",""),e["hp"],e["max_hp"]]
			if label.text!=label_text:label.text=label_text
			label.modulate=Color("#efc778") if e["rank"]!="normal" else Color("#e8dfd2")
		else:enemy_labels[i].hide()
	for i in range(warning_pool.size()):
		var visual:=warning_pool[i]
		visual.visible=i<sim.warnings.size()
		if not visual.visible:continue
		var w:Dictionary=sim.warnings[i]
		var size:float=float(w["radius"])
		var at:Vector2=w["pos"]
		if w["shape"]=="line" or w["shape"]=="projectile":
			var dir:Vector2=w["direction"]
			var length:float=4 if w["shape"]=="line" else 12
			visual.mesh=line_warning
			visual.position=p3(at+dir*length/2,0.035)
			visual.scale=Vector3(1.2 if w["shape"]=="line" else 0.65,1,length)
			visual.rotation.y=atan2(dir.x,dir.y)
		else:
			visual.mesh=circle_warning
			visual.position=p3(at,0.035)
			visual.scale=Vector3(size,1,size)
			visual.rotation.y=0
		var progress:float=1-float(w["left"])/maxf(0.01,float(w["delay"]))
		tint(visual,Color("#b93631").lerp(Color("#ffe0b0"),clampf(progress,0,1)))
	for i in range(shot_pool.size()):
		var visual:=shot_pool[i]
		visual.visible=i<sim.projectiles.size()
		if visual.visible:
			var shot:Dictionary=sim.projectiles[i]
			visual.position=p3(shot["pos"],0.55)
			visual.scale=Vector3(0.75,0.75,1.7)
			visual.rotation.y=atan2(float(shot["direction"].x),float(shot["direction"].y))
			tint(visual,damage_color(str(shot["type"])) if bool(shot["friendly"]) else Color("#e3584b"))
	for i in range(zone_pool.size()):
		var visual:=zone_pool[i]
		visual.visible=i<sim.zones.size()
		if visual.visible:
			var zone:Dictionary=sim.zones[i]
			visual.position=p3(zone["pos"],0.02)
			visual.scale=Vector3(float(zone["radius"]),1,float(zone["radius"]))
			tint(visual,damage_color(str(zone["type"])).darkened(0.35))
	for i in range(drop_pool.size()):
		var visual:=drop_pool[i]
		visual.visible=i<sim.drops.size()
		if visual.visible:
			var drop:Dictionary=sim.drops[i]
			visual.position=p3(drop["pos"],0.25)
			tint(visual,Color("#ff7a18" if int(drop["rarity"])==4 else "#d4a017" if int(drop["gold"])>0 else "#93b7d9"))
	for i in range(lore_pool.size()):
		var visual:=lore_pool[i]
		visual.visible=i<sim.lore_nodes.size() and not sim.lore_seen.has(sim.lore_nodes[i]["id"])
		if visual.visible:visual.position=p3(sim.lore_nodes[i]["pos"],0.35)
	shrine_view.visible=sim.shrine_kind!="" and not sim.shrine_used
	chest_view.visible=sim.chest_pos!=Vector2.ZERO and not sim.chest_opened
	if map_panel.visible:map_panel.queue_redraw()
	var skill:Dictionary={"primary":sim.skill_def(true),"secondary":sim.skill_def(false)}
	hud.text="%s • %s • niv. %d • %d or\nVie %d/%d | Mana %d/%d | Souffle %d\n%s (%.1fs) • %s (%.1fs) • %s"%[sim.floors[sim.floor_index-1]["name"],sim.class_id,sim.level,sim.gold,sim.hp,sim.max_hp,sim.mana,sim.max_mana,sim.stamina,skill["primary"]["name"],sim.primary_cd,skill["secondary"]["name"],sim.secondary_cd,sim.weapon_name]
	status.text="%s\nSac %d | Fioles %d/%d | Gestes %d | %s\nZQSD/WASD • clic gauche : cible/déplacement • clic droit : sort • E : geste • Espace • F • Échap"%[sim.message,sim.inventory.size(),sim.potions[0],sim.potions[1],sim.skill_points,"Serment actif" if sim.vow else "Sans serment"]

func damage_color(kind:String)->Color:
	return Color({"physical":"#d6cbb2","fire":"#f09a46","cold":"#80c9f0","poison":"#83b75a","shadow":"#ad83e2","arcane":"#e7d4ff"}.get(kind,"#c7c0b9"))

func cursor()->Vector2:
	var origin:=camera.project_ray_origin(get_viewport().get_mouse_position())
	var dir:=camera.project_ray_normal(get_viewport().get_mouse_position())
	if absf(dir.y)<0.001:return sim.pos
	var p:=origin+dir*(-origin.y/dir.y)
	return Vector2(p.x,p.z)

func camera_follow(delta:float)->void:
	visual_clock+=delta
	camera_impulse=maxf(0.0,camera_impulse-delta*0.65)
	var shake:=Vector3.ZERO
	if not bool(presentation.get("reduce_motion",false)):
		shake=Vector3(sin(visual_clock*83.0),cos(visual_clock*71.0),0)*camera_impulse
	camera.position=camera.position.lerp(player.position+camera_offset,1.0-exp(-delta/0.12))+shake*delta*12.0

func touch_aim()->Vector2:
	var result:Vector2=sim.pos+sim.facing*5
	var distance:float=8.0
	for e in sim.enemies:
		var d:float=sim.pos.distance_to(e["pos"])
		if float(e["hp"])>0 and d<distance and sim.clear_line(sim.pos,e["pos"]):distance=d;result=e["pos"]
	return result

func _physics_process(delta:float)->void:
	visual_dt=delta
	if benchmark_driver==null and WebHost.is_web():
		var hidden:bool=WebHost.hidden()
		if hidden and not was_hidden:
			if sim.outcome!="dead":save_run(false)
			set_run_paused(true)
		was_hidden=hidden
	if touch_controls!=null:touch_controls.set_active(not (paused_run or skills_panel.visible or bag_panel.visible or journal_panel.visible or settings_panel.visible))
	if WebHost.qa_enabled():
		web_qa_clock+=delta
		if web_qa_clock>=0.25:
			web_qa_clock=0.0
			var controls:Dictionary={}
			for key in web_qa_buttons:
				if web_qa_buttons[key].is_visible_in_tree():controls[key]=WebHost.normalized_center(web_qa_buttons[key])
			WebHost.qa_report({"scene":"expedition","class":sim.class_id,"floor":sim.floor_index,"position":[sim.pos.x,sim.pos.y],"stamina":sim.stamina,"primary_cd":sim.primary_cd,"dodges":sim.run_dodges,"message":sim.message,"paused":paused_run,"seconds":sim.seconds,"transfer_open":is_instance_valid(transfer),"transfer_length":transfer.editor.text.length() if is_instance_valid(transfer) and is_instance_valid(transfer.editor) else 0,"transfer_close":WebHost.normalized_center(transfer.close_button) if is_instance_valid(transfer) and is_instance_valid(transfer.close_button) else [],"talents_open":skills_panel.visible,"talent_rows":skill_list.get_child_count(),"persistent":WebHost.persistent_storage(),"window":[get_window().size.x,get_window().size.y],"held_inputs":{"right":Input.is_action_pressed("move_right"),"primary":Input.is_action_pressed("touch_primary")},"buttons":controls,"touch":touch_controls.qa_positions() if touch_controls!=null else {}})
	if benchmark_driver!=null:
		benchmark_driver.step(sim,delta)
		if visual_floor!=sim.floor_index:rebuild_floor()
		vfx.observe(sim,delta)
		update_visuals()
		camera_follow(delta)
		return
	if paused_run:
		if Input.is_action_just_pressed("pause") and not is_instance_valid(transfer) and not was_hidden:set_run_paused(false)
		return
	if Input.is_action_just_pressed("inventory"):menu_action("bag")
	if Input.is_action_just_pressed("map"):menu_action("map")
	if skills_panel.visible or bag_panel.visible or journal_panel.visible or settings_panel.visible:
		update_visuals()
		if Input.is_action_just_pressed("pause"):skills_panel.hide();bag_panel.hide();journal_panel.hide();settings_panel.hide()
		return
	var axis:=Vector2(Input.get_axis("move_left","move_right"),Input.get_axis("move_back","move_forward"))
	var wish:=Movement.wish(camera.global_transform.basis,axis)
	aim=cursor()
	var pad_basic:bool=false
	var pads:=Input.get_connected_joypads()
	if not pads.is_empty():
		var pad:int=pads[0]
		var stick:=Vector2(Input.get_joy_axis(pad,JOY_AXIS_RIGHT_X),-Input.get_joy_axis(pad,JOY_AXIS_RIGHT_Y))
		if stick.length()>0.25:
			var direction:=Movement.wish(camera.global_transform.basis,stick)
			aim=sim.pos+Vector2(direction.x,direction.z)*8
		elif Vector2(wish.x,wish.z).length()>0.1:aim=sim.pos+Vector2(wish.x,wish.z)*8
		else:aim=sim.pos+sim.facing*8
		pad_basic=Input.is_joy_button_pressed(pad,JOY_BUTTON_X)
	var touch_attack:bool=Input.is_action_pressed("touch_basic")
	var touch_primary:bool=Input.is_action_just_pressed("touch_primary")
	var touch_secondary:bool=Input.is_action_just_pressed("touch_secondary")
	if touch_attack or touch_primary or touch_secondary:aim=touch_aim()
	sim.tick(delta,Vector2(wish.x,wish.z),aim,touch_attack or pad_basic or (Input.is_action_pressed("basic_attack") and Input.is_physical_key_pressed(KEY_SHIFT)),touch_primary or Input.is_action_just_pressed("skill_primary"),touch_secondary or Input.is_action_just_pressed("skill_secondary"),Input.is_action_just_pressed("dodge"))
	if Input.is_action_just_pressed("potion_1"):sim.potion(0)
	if Input.is_action_just_pressed("potion_2"):sim.potion(1)
	if Input.is_action_just_pressed("interact"):
		var previous:int=sim.floor_index
		var dead:bool=sim.outcome=="dead"
		sim.interact()
		if previous!=sim.floor_index or dead:rebuild_floor()
	if Input.is_action_just_pressed("save"):save_run()
	if Input.is_action_just_pressed("load"):load_run()
	autosave_timer+=delta
	if autosave_timer>=20 and sim.outcome=="play":save_run(false);autosave_timer=0
	audio.observe(sim)
	vfx.observe(sim,delta)
	if Input.is_action_just_pressed("pause"):
		if sim.outcome!="dead":save_run(false)
		set_run_paused(true)
		return
	update_visuals()
	camera_follow(delta)

func _unhandled_input(event:InputEvent)->void:
	if benchmark_driver!=null or paused_run or is_instance_valid(transfer) or skills_panel.visible or bag_panel.visible or journal_panel.visible or settings_panel.visible:return
	if event is InputEventMouseButton and event.pressed and event.button_index==MOUSE_BUTTON_LEFT:sim.set_click(cursor())

func save_run(notify:bool=true)->bool:
	if sim.outcome=="dead":return false
	var ok:bool=SaveManager.write_slot(sim.snapshot())
	if notify:
		sim.message="Sauvegarde native écrite — emplacement %d."%(SaveManager.active_slot+1) if ok else "Sauvegarde impossible."
		if ok and not WebHost.persistent_storage():sim.message+=" Stockage temporaire : exporte le code."
	return ok

func load_run()->void:
	var candidates:Array[Dictionary]=SaveManager.read_candidates()
	if candidates.is_empty():sim.message="Aucune sauvegarde native valide.";return
	for saved in candidates:
		var candidate:RefCounted=SaveManager.validated_sim(saved)
		if candidate==null:continue
		sim=candidate
		map_panel.sim=sim
		Game.class_id=StringName(sim.class_id)
		Game.run_seed=sim.seed_value
		rebuild_floor()
		audio.reset_state()
		return
	sim.message="Sauvegardes natives incompatibles."
