extends Node3D
## Pooled lightweight impact particles, independent of collision and telegraphs.
var bursts:Array[Dictionary]=[]
var pieces:Array[MeshInstance3D]=[]
var previous:Dictionary={}
const MAX:int=96
var effects_enabled:bool=true
var particle_budget:int=96
func _ready()->void:
	var shape:=SphereMesh.new();shape.radius=0.045;shape.height=0.09;shape.radial_segments=6;shape.rings=3
	for i in range(MAX):
		var node:=MeshInstance3D.new();node.mesh=shape
		var m:=StandardMaterial3D.new();m.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED;m.albedo_color=Color("#efb677")
		node.material_override=m;add_child(node);node.hide();pieces.append(node)
func reset()->void:
	previous.clear();bursts.clear()
	for p in pieces:p.hide()
func impact(at:Vector2,color:Color,id:int)->void:
	for i in range(5):
		if not effects_enabled or bursts.size()>=particle_budget:return
		var angle:float=(float(id)*0.7+float(i)*TAU/5.0)
		bursts.append({"p":Vector3(at.x,0.72,at.y),"v":Vector3(cos(angle)*1.8,1.4+0.12*i,sin(angle)*1.8),"left":0.26+0.035*i,"color":color})
func observe(sim:RefCounted,dt:float)->void:
	if not effects_enabled:
		if not bursts.is_empty():reset()
		return
	var next:Dictionary={}
	for e in sim.enemies:
		var id:int=e["id"];var hp:float=e["hp"]
		next[id]=hp
		if previous.has(id) and hp<float(previous[id])-0.5:impact(e["pos"],Color("#c9a8ff") if e["kind"] in ["name_eater","hollow_regent"] else Color("#e8ab77"),id)
	previous=next
	for i in range(bursts.size()-1,-1,-1):
		var b:Dictionary=bursts[i];b["left"]-=dt
		if float(b["left"])<=0:bursts.remove_at(i);continue
		b["p"]=Vector3(b["p"])+Vector3(b["v"])*dt
		b["v"]=Vector3(b["v"])+Vector3(0,-5,0)*dt
	for i in range(pieces.size()):
		var p:=pieces[i];p.visible=i<bursts.size()
		if p.visible:
			var b:Dictionary=bursts[i];p.position=b["p"];p.scale=Vector3.ONE*clampf(float(b["left"])*4,0.12,1.0)
			p.material_override.albedo_color=b["color"]
