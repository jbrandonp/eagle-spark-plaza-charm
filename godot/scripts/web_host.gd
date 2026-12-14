extends RefCounted
## Web-only adapter. No Muse SDK dependency and no network calls.
static func is_web()->bool:
	return OS.has_feature("web")
static func touch_available()->bool:
	if DisplayServer.is_touchscreen_available():return true
	if not is_web():return false
	var nav=JavaScriptBridge.get_interface("navigator")
	return nav!=null and int(nav.maxTouchPoints)>0
static func configure_window(window:Window)->void:
	if is_web():
		var target:=Vector2i(960,1280) if window.size.y>window.size.x else Vector2i(1280,720)
		if window.content_scale_size!=target:window.content_scale_size=target
static func hidden()->bool:
	if not is_web():return false
	var doc=JavaScriptBridge.get_interface("document")
	return doc!=null and bool(doc.hidden)
static func persistent_storage()->bool:
	return not is_web() or OS.is_userfs_persistent()
static func qa_enabled()->bool:
	if not is_web():return false
	var location=JavaScriptBridge.get_interface("location")
	return location!=null and str(location.search).contains("qa_native=1")
static func qa_report(value:Dictionary)->void:
	if qa_enabled():JavaScriptBridge.eval("window.__sotaNative="+JSON.stringify(value))
static func normalized_center(control:Control)->Array:
	var p:Vector2=control.get_global_transform_with_canvas()* (control.size*0.5)
	var size:Vector2=control.get_viewport().get_visible_rect().size
	return [p.x/maxf(1,size.x),p.y/maxf(1,size.y)]
