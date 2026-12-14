extends CanvasLayer
## In-scene modal: avoids embedded Window focus and touch dismissal races.
signal imported
var editor:TextEdit
var feedback:Label
var close_button:Button
var can_import:bool=false
var closing:bool=false
func configure(code:String,allow_import:bool,portable_code:String="")->void:
	can_import=allow_import
	layer=50
	var root:=Control.new();add_child(root);root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT);root.mouse_filter=Control.MOUSE_FILTER_STOP
	var backdrop:=ColorRect.new();root.add_child(backdrop);backdrop.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT);backdrop.color=Color("#100d14e8");backdrop.mouse_filter=Control.MOUSE_FILTER_IGNORE
	var margin:=MarginContainer.new();root.add_child(margin);margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	for edge in ["margin_left","margin_right","margin_top","margin_bottom"]:margin.add_theme_constant_override(edge,20)
	var panel:=PanelContainer.new();margin.add_child(panel)
	var content:=VBoxContainer.new();panel.add_child(content);content.add_theme_constant_override("separation",10)
	var heading:=HBoxContainer.new();content.add_child(heading)
	var title:=Label.new();title.text="TRANSFÉRER UNE EXPÉDITION";title.size_flags_horizontal=Control.SIZE_EXPAND_FILL;title.add_theme_font_size_override("font_size",24);heading.add_child(title)
	close_button=Button.new();close_button.text="Fermer";close_button.custom_minimum_size=Vector2(150,80);heading.add_child(close_button)
	close_button.pressed.connect(close_modal)
	var hint:=Label.new();hint.text="Sauvegarde complète 3D ou point de reprise 2D/3D au départ d’un étage intact. Le point de reprise recrée le donjon, rend les points d’attributs et adapte les fioles.";hint.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;content.add_child(hint)
	if not portable_code.is_empty():
		var modes:=HFlowContainer.new();content.add_child(modes)
		var portable_button:=Button.new();portable_button.text="Code 2D / 3D (point de reprise)";portable_button.custom_minimum_size.y=80;modes.add_child(portable_button)
		portable_button.pressed.connect(func():editor.text=portable_code)
		var full_button:=Button.new();full_button.text="Code 3D complet";full_button.custom_minimum_size.y=80;modes.add_child(full_button)
		full_button.pressed.connect(func():editor.text=code)
	editor=TextEdit.new();editor.size_flags_vertical=Control.SIZE_EXPAND_FILL;editor.custom_minimum_size.y=130;editor.wrap_mode=TextEdit.LINE_WRAPPING_BOUNDARY
	editor.text=code;editor.placeholder_text="Colle ici ton code de sauvegarde 3D ou point de reprise.";editor.editable=allow_import;content.add_child(editor)
	var row:=HFlowContainer.new();content.add_child(row)
	var select:=Button.new();select.text="Tout sélectionner";select.custom_minimum_size.y=80;row.add_child(select)
	select.pressed.connect(func():editor.grab_focus();editor.select_all())
	var copy:=Button.new();copy.text="Copier";copy.custom_minimum_size.y=80;row.add_child(copy)
	copy.pressed.connect(func():DisplayServer.clipboard_set(editor.text);editor.grab_focus();editor.select_all();feedback.text="Code sélectionné. Copie manuelle si le navigateur bloque le presse-papiers.")
	if allow_import:
		var paste:=Button.new();paste.text="Coller";paste.custom_minimum_size.y=80;row.add_child(paste)
		paste.pressed.connect(func():
			var value:=DisplayServer.clipboard_get()
			if not value.is_empty():editor.text=value)
		var apply:=Button.new();apply.text="Importer dans cet emplacement";apply.custom_minimum_size.y=80;row.add_child(apply)
		apply.pressed.connect(import_code)
	feedback=Label.new();feedback.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;content.add_child(feedback)
	close_button.grab_focus()
func close_modal()->void:
	if closing:return
	closing=true
	call_deferred("queue_free")
func _input(event:InputEvent)->void:
	if event.is_action_pressed("ui_cancel"):
		get_viewport().set_input_as_handled()
		close_modal()
func import_code()->void:
	if not can_import:return
	if not SaveManager.import_slot(editor.text):
		feedback.text="Code invalide, incompatible ou stockage indisponible. Sauvegarde précédente conservée."
		return
	feedback.text="Expédition importée. Tu peux reprendre la partie."
	imported.emit()
