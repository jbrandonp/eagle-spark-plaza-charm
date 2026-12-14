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

# Store transforms per shared material. No physics or gameplay state is changed.
static func add_block(batches:Dictionary,mat:Material,at:Vector3,size:Vector3,yaw:float=0.0)->void:
	var key:int=mat.get_instance_id()
	if not batches.has(key):batches[key]={"material":mat,"transforms":[]}
	var rotation:=Basis(Vector3.UP,yaw)
	var basis:=Basis(rotation.x*size.x,rotation.y*size.y,rotation.z*size.z)
	batches[key]["transforms"].append(Transform3D(basis,at))

static func room_detail(parent:Node3D,batches:Dictionary,center:Vector3,radius:int,kind:String,color:Color)->int:
	var lights:int=0
	var mat:=stone(color.darkened(0.25))
	var trim:=stone(Color("#70604d"))
	if kind=="start" or kind=="boss":
		for sign_value in [-1,1]:
			var at:=center+Vector3(sign_value*float(radius)*1.5,0,0)
			add_block(batches,mat,at+Vector3(0,0.6,0),Vector3(0.72,1.2,0.72))
			add_block(batches,trim,at+Vector3(0,1.24,0),Vector3(0.90,0.18,0.9))
			for y in [0.2,0.5,0.8,1.1]:add_block(batches,trim,at+Vector3(0,y,-0.37),Vector3(0.74,0.035,0.055))
			add_block(batches,trim,at+Vector3(0,1.40,0),Vector3(0.22,0.16,0.22))
			var light:=OmniLight3D.new()
			light.light_color=Color("#ffc47e");light.light_energy=0.65;light.omni_range=6
			parent.add_child(light);light.position=at+Vector3(0,1.5,0);lights+=1
	if kind=="shrine":
		add_block(batches,trim,center+Vector3(0,0.1,0),Vector3(2.4,0.2,2.4))
		for i in range(8):
			var angle:float=i*TAU/8.0
			add_block(batches,mat,center+Vector3(cos(angle)*1.0,0.23,sin(angle)*1.0),Vector3(0.11,0.09,0.32),-angle)
	if kind=="treasure":
		for sign_value in [-1,1]:add_block(batches,trim,center+Vector3(sign_value*1.1,0.07,0),Vector3(0.18,0.14,1.7))
	return lights

static func floor_ornaments(batches:Dictionary,center:Vector3,kind:String,color:Color)->void:
	var trim:=stone(color.lightened(0.15))
	if kind in ["start","boss","shrine","treasure"]:
		for side in [-1,1]:
			for axis in [0,1]:
				var offset:=Vector3(side*1.6,0.015,0) if axis==0 else Vector3(0,0.015,side*1.6)
				var dimensions:=Vector3(0.07,0.025,3.2) if axis==0 else Vector3(3.2,0.025,0.07)
				add_block(batches,trim,center+offset,dimensions)

# The same original decorative geometry now shares one unit box per material.
# Keep lights separate; all blocks are cosmetic, so collision is unchanged.
static func decorate(parent:Node3D,rooms:Array,color:Color)->Dictionary:
	var batches:Dictionary={}
	var lights:int=0
	for room in rooms:
		var tile:Vector2i=room["center"]
		var at:=Vector3(tile.x*2.0+1.0,0,tile.y*2.0+1.0)
		lights+=room_detail(parent,batches,at,int(room["radius"]),String(room["kind"]),color)
		floor_ornaments(batches,at,String(room["kind"]),color)
	var mesh:=BoxMesh.new();mesh.size=Vector3.ONE
	var count:int=0
	for entry in batches.values():
		var transforms:Array=entry["transforms"]
		if transforms.is_empty():continue
		var mm:=MultiMesh.new();mm.transform_format=MultiMesh.TRANSFORM_3D;mm.mesh=mesh
		mm.instance_count=transforms.size()
		for i in range(transforms.size()):mm.set_instance_transform(i,transforms[i])
		var node:=MultiMeshInstance3D.new();node.multimesh=mm;node.material_override=entry["material"]
		parent.add_child(node);count+=transforms.size()
	return {"blocks":count,"batches":batches.size(),"lights":lights}
