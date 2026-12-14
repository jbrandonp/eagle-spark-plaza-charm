extends AcceptDialog
## Text exchange is usable even when the host blocks clipboard or file downloads.
signal imported
var editor:TextEdit
var feedback:Label
var can_import:bool=false
func configure(code:String,allow_import:bool,portable_code:String="")->void:
	can_import=allow_import
	title="Transférer une expédition"
	ok_button_text="Fermer"
	var content:=VBoxContainer.new()
	content.custom_minimum_size=Vector2(470,360)
	add_child(content)
	var hint:=Label.new()
	hint.text="Copie ce code sur ton autre appareil. Sauvegarde complète 3D, ou point de reprise inter-moteurs au départ d’un étage. Le point de reprise recrée le donjon, rend les points d’attributs et adapte la ceinture de fioles."
	hint.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	content.add_child(hint)
	editor=TextEdit.new();editor.custom_minimum_size=Vector2(450,215);editor.wrap_mode=TextEdit.LINE_WRAPPING_BOUNDARY
	editor.text=code;editor.placeholder_text="Colle ici ton code de sauvegarde 3D."
	editor.editable=allow_import
	content.add_child(editor)
	if not portable_code.is_empty():
		var portable_button:=Button.new();portable_button.text="Code 2D / 3D (point de reprise)";content.add_child(portable_button)
		portable_button.pressed.connect(func():editor.text=portable_code)
		var full_button:=Button.new();full_button.text="Code 3D complet";content.add_child(full_button)
		full_button.pressed.connect(func():editor.text=code)
	var row:=HBoxContainer.new();content.add_child(row)
	var select:=Button.new();select.text="Tout sélectionner";row.add_child(select)
	select.pressed.connect(func():editor.grab_focus();editor.select_all())
	var copy:=Button.new();copy.text="Copier";row.add_child(copy)
	copy.pressed.connect(func():DisplayServer.clipboard_set(editor.text);editor.grab_focus();editor.select_all();feedback.text="Code sélectionné. Copie manuelle si le navigateur bloque le presse-papiers.")
	if allow_import:
		var paste:=Button.new();paste.text="Coller";row.add_child(paste)
		paste.pressed.connect(func():
			var value:=DisplayServer.clipboard_get()
			if not value.is_empty():editor.text=value)
		var apply:=Button.new();apply.text="Importer dans cet emplacement";content.add_child(apply)
		apply.pressed.connect(import_code)
	feedback=Label.new();feedback.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;content.add_child(feedback)
	close_requested.connect(queue_free)
	confirmed.connect(queue_free)
	canceled.connect(queue_free)
	popup_centered(Vector2i(530,430))
func import_code()->void:
	if not can_import:return
	if not SaveManager.import_slot(editor.text):
		feedback.text="Code invalide, incompatible ou stockage indisponible. Sauvegarde précédente conservée."
		return
	feedback.text="Expédition importée. Tu peux reprendre la partie."
	imported.emit()
