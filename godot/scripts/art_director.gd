extends RefCounted
## Reusable modular environment primitives and generated PBR-like stone surfaces.
static var cache:Dictionary={}

static func stone(color:Color)->StandardMaterial3D:
	var key:String=color.to_html()
	if cache.has(key):return cache[key]
	var noise:=FastNoiseLite.new()
	noise.seed=813;noise.frequency=0.075
	var texture:=NoiseTexture2D.new()
	texture.width=256;texture.height=256;texture.seamless=true
	texture.noise=noise
	var ramp:=Gradient.new()
	ramp.set_color(0,color.darkened(0.24));ramp.set_color(1,color.lightened(0.13))
	texture.color_ramp=ramp
	var mat:=StandardMaterial3D.new()
	mat.albedo_texture=texture;mat.roughness=0.87
	var normal:=NoiseTexture2D.new();normal.width=256;normal.height=256;normal.seamless=true;normal.noise=noise;normal.as_normal_map=true;normal.bump_strength=1.8
	mat.normal_enabled=true;mat.normal_texture=normal;mat.normal_scale=0.55
	var rough:=NoiseTexture2D.new();rough.width=128;rough.height=128;rough.seamless=true;rough.noise=noise
	var rough_ramp:=Gradient.new();rough_ramp.set_color(0,Color(0.65,0.65,0.65));rough_ramp.set_color(1,Color(0.95,0.95,0.95));rough.color_ramp=rough_ramp
	mat.roughness_texture=rough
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
			for y in [0.2,0.5,0.8,1.1]:block(parent,at+Vector3(0,y,-0.37),Vector3(0.74,0.035,0.055),trim)
			block(parent,at+Vector3(0,1.40,0),Vector3(0.22,0.16,0.22),trim)
			var light:=OmniLight3D.new()
			light.light_color=Color("#ffc47e");light.light_energy=0.65;light.omni_range=6
			parent.add_child(light);light.position=at+Vector3(0,1.5,0)
	if kind=="shrine":
		block(parent,center+Vector3(0,0.1,0),Vector3(2.4,0.2,2.4),trim)
		for i in range(8):
			var angle:float=i*TAU/8.0
			var marker:=block(parent,center+Vector3(cos(angle)*1.0,0.23,sin(angle)*1.0),Vector3(0.11,0.09,0.32),mat)
			marker.rotation.y=-angle
	if kind=="treasure":
		for s in [-1,1]:block(parent,center+Vector3(s*1.1,0.07,0),Vector3(0.18,0.14,1.7),trim)

# Readable floor inscriptions and architectural trims, kept outside simulation.
static func floor_ornaments(parent:Node3D,center:Vector3,kind:String,color:Color)->void:
	var trim:=stone(color.lightened(0.15))
	if kind in ["start","boss","shrine","treasure"]:
		for side in [-1,1]:
			for axis in [0,1]:
				var offset:=Vector3(side*1.6,0.015,0) if axis==0 else Vector3(0,0.015,side*1.6)
				var dimensions:=Vector3(0.07,0.025,3.2) if axis==0 else Vector3(3.2,0.025,0.07)
				block(parent,center+offset,dimensions,trim)
