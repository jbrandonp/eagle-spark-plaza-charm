extends Control
## Internal content workbench, run from Godot editor (F6), never exported.
const SOURCES={"Compétences":["catalog","skills"],"Bases d’équipement":["catalog","bases"],"Affixes":["catalog","affixes"],"Objets uniques":["catalog","uniques"],"Ennemis Acte I":["campaign","enemies"],"Étages Acte I":["floors",""],"Quêtes Acte I":["story","chapters"],"Fragments Acte I":["lore",""],"Ennemis II–III":["expansion","enemies"],"Étages II–III":["expansion","floors"],"Quêtes II–III":["expansion","chapters"],"Fragments II–III":["expansion","lore"],"Spécialisations":["crafting","specializations"],"Compétences Vigile":["native_classes","skills"],"Ennemis IV":["epilogue","enemies"],"Étages IV":["epilogue","floors"],"Quêtes IV":["epilogue","chapters"],"Fragments IV":["epilogue","lore"]}
var select:OptionButton
var rows:ItemList
var edit:TextEdit
var result:Label
var key_edit:LineEdit
var root_data:Variant
var source_name:String=""
var collection_key:String=""
var current_rows:Variant
var row_keys:Array=[]
var active_index:int=-1
var search:LineEdit
var dirty:bool=false
var undo_stack:Array[String]=[]
var field_panel:VBoxContainer

func _ready()->void:
	var base:=VBoxContainer.new()
	add_child(base)
	base.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT,Control.PRESET_MODE_MINSIZE,20)
	var title:=Label.new();title.text="SHADOWS OF THE ABYSS — ATELIER DE CONTENU"
	title.add_theme_font_size_override("font_size",25);base.add_child(title)
	var top:=HBoxContainer.new();base.add_child(top)
	select=OptionButton.new()
	for name in SOURCES:select.add_item(name)
	top.add_child(select)
	select.item_selected.connect(load_source)
	button(top,"Recharger",func():load_source(select.selected))
	button(top,"Ajouter",add_row)
	button(top,"Annuler dernière modification",undo_change)
	button(top,"Supprimer",delete_row)
	button(top,"Appliquer la ligne",apply_row)
	button(top,"Valider / enregistrer",save_source)
	search=LineEdit.new();search.placeholder_text="Rechercher par nom ou identifiant";base.add_child(search)
	search.text_changed.connect(func(_value:String):refresh_rows())
	var split:=HSplitContainer.new();split.size_flags_vertical=Control.SIZE_EXPAND_FILL;base.add_child(split)
	rows=ItemList.new();rows.custom_minimum_size.x=290;split.add_child(rows);rows.item_selected.connect(pick_row)
	var right:=VBoxContainer.new();right.size_flags_horizontal=Control.SIZE_EXPAND_FILL;split.add_child(right)
	key_edit=LineEdit.new();key_edit.placeholder_text="Identifiant";right.add_child(key_edit)
	var form_scroll:=ScrollContainer.new();form_scroll.custom_minimum_size.y=225;right.add_child(form_scroll)
	field_panel=VBoxContainer.new();field_panel.size_flags_horizontal=Control.SIZE_EXPAND_FILL;form_scroll.add_child(field_panel)
	edit=TextEdit.new();edit.size_flags_vertical=Control.SIZE_EXPAND_FILL;edit.custom_minimum_size.y=250;right.add_child(edit)
	result=Label.new();result.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;base.add_child(result)
	load_source(0)

func button(parent:Node,title:String,action:Callable)->void:
	var b:=Button.new();b.text=title;b.pressed.connect(action);parent.add_child(b)

func load_source(index:int)->void:
	var keys:Array=SOURCES.keys()
	var source:Array=SOURCES[keys[index]]
	source_name=source[0];collection_key=source[1]
	var path:String="res://data/"+source_name+".json"
	if source_name=="catalog" and FileAccess.file_exists("res://tools/catalog.draft.json"):path="res://tools/catalog.draft.json"
	root_data=JSON.parse_string(FileAccess.get_file_as_string(path))
	current_rows=root_data if collection_key=="" else root_data[collection_key]
	active_index=-1;edit.text="";key_edit.text="";dirty=false;undo_stack.clear();search.text=""
	clear_fields()
	refresh_rows()
	result.text="Catalogue partagé : brouillon, puis appliquer via le script." if source_name=="catalog" else "Modifier la ligne, appliquer, puis enregistrer le fichier natif."

func refresh_rows()->void:
	rows.clear();row_keys.clear();active_index=-1
	var keys:Array=current_rows.keys() if current_rows is Dictionary else Array(range(current_rows.size()))
	for key in keys:
		var row:Variant=current_rows[key]
		var title:String=str(row.get("name",row.get("title",row.get("id",key)))) if row is Dictionary else str(key)
		var id:String=str(row.get("id",key)) if row is Dictionary else str(key)
		if search.text!="" and not (title+" "+id).to_lower().contains(search.text.to_lower()):continue
		row_keys.append(key);rows.add_item(title+" · "+id)

func pick_row(index:int)->void:
	active_index=index
	var key:Variant=row_keys[index]
	var row:Variant=current_rows[key]
	key_edit.text=str(key) if current_rows is Dictionary else str(row.get("id",""))
	edit.text=JSON.stringify(row,"  ")
	build_fields(row)

func clear_fields()->void:
	for child in field_panel.get_children():field_panel.remove_child(child);child.queue_free()

func build_fields(row:Dictionary)->void:
	clear_fields()
	for key in row:
		if key in ["id","classId","tree","unlock","maxRank","passive"] or row[key] is Dictionary or row[key] is Array or row[key]==null:continue
		var line:=HBoxContainer.new();field_panel.add_child(line)
		var label:=Label.new();label.text=str(key);label.custom_minimum_size.x=125;line.add_child(label)
		if row[key] is bool:
			var toggle:=CheckBox.new();toggle.button_pressed=row[key];toggle.toggled.connect(func(value:bool):set_field(key,value));line.add_child(toggle)
		elif row[key] is float or row[key] is int:
			var number:=SpinBox.new();number.min_value=-100000;number.max_value=100000;number.step=0.01;number.value=float(row[key]);number.value_changed.connect(func(value:float):set_field(key,value));line.add_child(number)
		else:
			var input:=LineEdit.new();input.text=str(row[key]);input.size_flags_horizontal=Control.SIZE_EXPAND_FILL;input.text_changed.connect(func(value:String):set_field(key,value));line.add_child(input)

func set_field(key:String,value:Variant)->void:
	var row:Variant=JSON.parse_string(edit.text)
	if row is Dictionary:row[key]=value;edit.text=JSON.stringify(row,"  ")

func remember()->void:
	undo_stack.append(JSON.stringify(root_data));if undo_stack.size()>20:undo_stack.pop_front()
	dirty=true

func undo_change()->void:
	if undo_stack.is_empty():return
	root_data=JSON.parse_string(undo_stack.pop_back());current_rows=root_data if collection_key=="" else root_data[collection_key]
	clear_fields();edit.text="";refresh_rows();dirty=true;result.text="Dernière modification annulée."

func add_row()->void:
	if source_name=="catalog":result.text="Identifiants partagés verrouillés.";return
	clear_fields();active_index=-1
	key_edit.text="new_id" if current_rows is Dictionary else ""
	edit.text="{\n  \"id\": \"new_id\",\n  \"name\": \"Nouveau\"\n}"
	result.text="Compléter tous les champs, puis appliquer."

func delete_row()->void:
	if source_name=="catalog":result.text="Identifiants partagés verrouillés.";return
	if active_index<0:return
	remember()
	var key:Variant=row_keys[active_index]
	if current_rows is Dictionary:current_rows.erase(key)
	else:current_rows.remove_at(int(key))
	active_index=-1;edit.text="";refresh_rows()
	result.text="Suppression en mémoire uniquement."

func apply_row()->void:
	var row:Variant=JSON.parse_string(edit.text)
	if not row is Dictionary:result.text="Une ligne doit être un objet JSON.";return
	if source_name=="catalog" and (active_index<0 or row.get("id")!=current_rows[row_keys[active_index]].get("id")):result.text="Identifiant partagé immuable.";return
	remember()
	if current_rows is Dictionary:
		var key:String=key_edit.text.strip_edges()
		if key=="" or (active_index<0 and current_rows.has(key)):result.text="Identifiant vide ou déjà utilisé.";return
		if active_index>=0 and str(row_keys[active_index])!=key:
			if current_rows.has(key):result.text="Identifiant déjà utilisé.";return
			current_rows.erase(row_keys[active_index])
		current_rows[key]=row
	else:
		if active_index<0:current_rows.append(row)
		else:current_rows[int(row_keys[active_index])]=row
	active_index=-1;refresh_rows();result.text="Ligne modifiée en mémoire."

func valid_rows()->bool:
	var seen:Dictionary={}
	for key in (current_rows.keys() if current_rows is Dictionary else range(current_rows.size())):
		var row:Variant=current_rows[key]
		if not row is Dictionary:return false
		var id:String=str(key) if current_rows is Dictionary else str(row.get("id",row.get("floor","")))
		if id=="" or seen.has(id):return false
		seen[id]=true
		if collection_key=="enemies":
			for field in ["hp","damage","armor","defense","speed","range","radius","windup","recovery","home"]:
				if not row.has(field) or not (row[field] is float or row[field] is int) or float(row[field])<0:return false
			if not row.has("name") or not row.has("type"):return false
		if collection_key=="floors" or source_name=="floors":
			if not row.get("foes") is Array or not row.get("rooms") is Array or row["rooms"].size()!=2 or not row.has("guardian"):return false
			if int(row["rooms"][0])<4 or int(row["rooms"][1])>9 or int(row["rooms"][0])>int(row["rooms"][1]):return false
		if collection_key=="skills":
			for field in ["classId","tree","name","delivery","cooldown","mana","stamina","tags"]:
				if not row.has(field):return false
	return true

func save_source()->void:
	if not OS.has_feature("editor"):result.text="Écriture désactivée hors éditeur.";return
	if not valid_rows():result.text="Validation de structure échouée. Aucun fichier écrit.";return
	var path:String="res://tools/catalog.draft.json" if source_name=="catalog" else "res://data/"+source_name+".json"
	if FileAccess.file_exists(path):
		var backup:=FileAccess.open("user://content-"+source_name+".bak.json",FileAccess.WRITE)
		if backup!=null:backup.store_string(FileAccess.get_file_as_string(path));backup.close()
	var file:=FileAccess.open(path,FileAccess.WRITE)
	if file==null:result.text="Écriture impossible.";return
	file.store_string(JSON.stringify(root_data,"  ")+"\n");file.close()
	dirty=false
	result.text="Enregistré : "+path+" — lancer la validation globale avant commit."
