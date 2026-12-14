extends RefCounted
## Local display-only options. No gameplay or simulation data is modified.
const PATH:String="user://presentation.cfg"
const DEFAULTS:Dictionary={"reduce_motion":false,"particles":true,"quality":1}
static func load_options()->Dictionary:
	var cfg:=ConfigFile.new()
	var result:Dictionary=DEFAULTS.duplicate()
	if cfg.load(PATH)!=OK:
		if OS.has_feature("web") and preload("res://scripts/web_host.gd").touch_available():
			result["quality"]=0
		return result
	for key in ["reduce_motion","particles"]:
		var value:Variant=cfg.get_value("display",key,result[key])
		if value is bool:result[key]=value
	var quality:Variant=cfg.get_value("display","quality",1)
	if quality is int and quality>=0 and quality<=2:result["quality"]=quality
	return result
static func save_options(options:Dictionary)->bool:
	var cfg:=ConfigFile.new()
	for key in DEFAULTS:cfg.set_value("display",key,options.get(key,DEFAULTS[key]))
	return cfg.save(PATH)==OK
static func apply(viewport:Viewport,options:Dictionary)->void:
	match int(options.get("quality",1)):
		0:viewport.msaa_3d=Viewport.MSAA_DISABLED
		1:viewport.msaa_3d=Viewport.MSAA_2X
		2:viewport.msaa_3d=Viewport.MSAA_4X
