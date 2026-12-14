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
	print("VISUAL smoke: three rendered screenshots")
	quit(0)
