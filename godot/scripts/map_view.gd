extends Control
var sim:RefCounted
func _ready()->void:
	mouse_filter=Control.MOUSE_FILTER_IGNORE
func _draw()->void:
	draw_rect(Rect2(Vector2.ZERO,size),Color("#14141c"))
	if sim==null:return
	var tile_size:float=minf(size.x,size.y)/48.0
	for key in sim.discovered:
		var idx:int=int(key)
		var p:=Vector2(idx%48,idx/48)*tile_size
		draw_rect(Rect2(p,Vector2.ONE*tile_size),Color("#67606c"))
	for cell in [sim.plan["boss"],sim.plan["start"]]:
		if sim.discovered.has(str(cell.y*48+cell.x)):
			draw_circle((Vector2(cell)+Vector2(0.5,0.5))*tile_size,4,Color("#d2a554"))
	draw_circle(sim.pos/2.0*tile_size,4,Color("#e9efff"))
