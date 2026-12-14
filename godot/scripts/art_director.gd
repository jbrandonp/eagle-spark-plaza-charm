extends RefCounted
## Reusable modular environment primitives and generated PBR-like stone surfaces.
static var cache:Dictionary={}

static func stone(color:Color)->StandardMaterial3D:
	var key:String=color.to_html()
	if cache.has(key):return cache[key]
	var noise:=FastNoiseLite.new()
	noise.seed=813;noise.frequency=0.075
	var texture:=NoiseTexture2D.new()
	texture.width=128;texture.height=128;texture.seamless=true
	texture.noise=noise
	var ramp:=Gradient.new()
	ramp.set_color(0,color.darkened(0.24));ramp.set_color(1,color.lightened(0.13))
	texture.color_ramp=ramp
	var mat:=StandardMaterial3D.new()
	mat.albedo_texture=texture;mat.roughness=0.95
	mat.texture_filter=BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	cache[key]=mat
	return mat

static func block(parent:Node3D,at:Vector3,size:Vector3,mat:Material)->MeshInstance3D:
	var mesh:=BoxMesh.new();mesh.size=size
	var node:=MeshInstance3D.new()
	node.mesh=mesh;node.material_override=mat
	parent.add_child(node);node.position=at
	return node

static func room_detail(parent:Node3D,center:Vector3,radius:int,kind:String,color:Color)->void:
	var mat:=stone(color.darkened(0.25))
	var trim:=stone(Color("#70604d"))
	if kind=="start" or kind=="boss":
		for sign_value in [-1,1]:
			var at:=center+Vector3(sign_value*float(radius)*1.5,0,0)
			block(parent,at+Vector3(0,0.6,0),Vector3(0.72,1.2,0.72),mat)
			block(parent,at+Vector3(0,1.24,0),Vector3(0.90,0.18,0.9),trim)
			var light:=OmniLight3D.new()
			light.light_color=Color("#ffc47e");light.light_energy=0.65;light.omni_range=6
			parent.add_child(light);light.position=at+Vector3(0,1.5,0)
	if kind=="shrine":
		block(parent,center+Vector3(0,0.1,0),Vector3(2.4,0.2,2.4),trim)
	if kind=="treasure":
		for s in [-1,1]:block(parent,center+Vector3(s*1.1,0.07,0),Vector3(0.18,0.14,1.7),trim)
