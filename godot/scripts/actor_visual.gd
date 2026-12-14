extends Node3D
## Original skinned modular character kit. Hard armor weights and blended shoulder/hip transitions.
static var materials:Dictionary={}
static var baked_meshes:Dictionary={}
var rig:Skeleton3D
var skinned:MeshInstance3D
var driven:Array[Node3D]=[]
var role:String=""
var body:Node3D
var right_arm:Node3D
var left_arm:Node3D
var left_leg:Node3D
var right_leg:Node3D
var head_pivot:Node3D
var left_elbow:Node3D
var right_elbow:Node3D
var left_knee:Node3D
var right_knee:Node3D
var left_hand:Node3D
var right_hand:Node3D
var left_foot:Node3D
var right_foot:Node3D
var mantle:Node3D
var recoil:float=0
var phase:float=0
var previous:=Vector3.ZERO
var initialized:bool=false

static func material(color:Color,metal:float=0.0)->StandardMaterial3D:
	var key:String=color.to_html()+str(metal)
	if materials.has(key):return materials[key]
	var m:=StandardMaterial3D.new()
	m.albedo_color=color;m.metallic=metal;m.roughness=0.64 if metal>0 else 0.9
	var noise:=FastNoiseLite.new();noise.seed=601;noise.frequency=0.16 if metal>0 else 0.28
	var normal:=NoiseTexture2D.new();normal.width=64;normal.height=64;normal.seamless=true;normal.noise=noise;normal.as_normal_map=true;normal.bump_strength=0.8 if metal>0 else 0.35
	m.normal_enabled=true;m.normal_texture=normal;m.normal_scale=0.35
	materials[key]=m
	return m

func pivot(parent:Node3D,at:Vector3)->Node3D:
	var p:=Node3D.new()
	parent.add_child(p);p.position=at
	return p

func mesh(parent:Node3D,shape:Mesh,at:Vector3,color:Color,metal:float=0.0)->MeshInstance3D:
	var p:=MeshInstance3D.new()
	p.mesh=shape;p.material_override=material(color,metal)
	parent.add_child(p);p.position=at
	return p

func block(parent:Node3D,at:Vector3,size:Vector3,color:Color,metal:float=0.0)->MeshInstance3D:
	var s:=BoxMesh.new();s.size=size
	return mesh(parent,s,at,color,metal)

func tapered(parent:Node3D,at:Vector3,top:float,bottom:float,height:float,color:Color,metal:float=0.0)->MeshInstance3D:
	var s:=CylinderMesh.new()
	s.top_radius=top;s.bottom_radius=bottom;s.height=height;s.radial_segments=12
	return mesh(parent,s,at,color,metal)

func orb(parent:Node3D,at:Vector3,radius:float,color:Color)->MeshInstance3D:
	var s:=SphereMesh.new()
	s.radius=radius;s.height=radius*2;s.radial_segments=12;s.rings=6
	return mesh(parent,s,at,color)

func configure(kind:String)->void:
	if role==kind:return
	role=kind
	phase=0;recoil=0
	driven.clear();rig=null;skinned=null
	for child in get_children():
		remove_child(child);child.queue_free()
	body=pivot(self,Vector3.ZERO)
	var cloth:=Color("#4a3039")
	var iron:=Color("#626774")
	var bone:=Color("#c6baa0")
	var bronze:=Color("#a2834c")
	var skin:=Color("#a49585")
	match role:
		"ashen":cloth=Color("#78382e")
		"vigile":cloth=Color("#455b73");iron=Color("#8d9499");bronze=Color("#d3bd83")
		"ink_wraith":cloth=Color("#222e3d");skin=Color("#8c9aaa");iron=Color("#596776")
		"iron_archivist":cloth=Color("#2b3f55");iron=Color("#9aadb8");bronze=Color("#b7c8bb")
		"lector":cloth=Color("#344e66")
		"nightwire":cloth=Color("#344f42")
		"bone_thrall":cloth=Color("#504a3f");skin=bone
		"ash_cultist":cloth=Color("#6b3f36")
		"grave_brute":cloth=Color("#504b45");iron=Color("#4f5056")
		"mournful_sacristan":cloth=Color("#292635")
		"drowned":cloth=Color("#375b59");skin=Color("#718a88");iron=Color("#7a877d")
		"brine_oracle":cloth=Color("#27515b");skin=Color("#9baaa0")
		"tide_warden":cloth=Color("#22464c");iron=Color("#648a8a");bronze=Color("#8d9560")
		"name_eater":cloth=Color("#45304b");skin=Color("#867695")
		"hollow_regent":cloth=Color("#4c2b43");bronze=Color("#c8a05b");skin=Color("#8c788e")
	if role=="crypt_bat":
		body.position.y=0.8
		orb(body,Vector3.ZERO,0.25,Color("#4b3b56"))
		right_arm=pivot(body,Vector3(0.18,0,0));left_arm=pivot(body,Vector3(-0.18,0,0))
		for pair in [[right_arm,1],[left_arm,-1]]:
			var wing:=PrismMesh.new()
			wing.size=Vector3(0.75,0.12,0.55)
			var part:=mesh(pair[0],wing,Vector3(float(pair[1])*0.35,0,0),Color("#6e546d"))
			part.rotation.z=float(pair[1])*0.2
		orb(body,Vector3(0,0,-0.23),0.14,Color("#9a685f"))
		bake_rig()
		return
	var robed:bool=role in ["lector","ash_cultist","mournful_sacristan","brine_oracle","hollow_regent","iron_archivist"]
	var skeletal:bool=role in ["bone_thrall","drowned","name_eater","ink_wraith"]
	tapered(body,Vector3(0,0.8,0),0.28 if robed else 0.35,0.41 if robed else 0.23,0.66,cloth)
	if skeletal:
		for i in range(3):block(body,Vector3(0,0.7+i*0.13,-0.24),Vector3(0.4,0.065,0.08),bone)
	else:
		block(body,Vector3(0,1.02,-0.23),Vector3(0.42,0.24,0.10),iron,0.6)
		block(body,Vector3(0,0.55,0),Vector3(0.58,0.10,0.46),bronze,0.65)
		if robed:tapered(body,Vector3(0,0.36,0),0.24,0.43,0.65,cloth)
	head_pivot=pivot(body,Vector3(0,1.22,0))
	orb(head_pivot,Vector3(0,0.07,0),0.22,skin)
	if robed:tapered(head_pivot,Vector3(0,0.17,0.035),0.08,0.27,0.38,cloth)
	else:
		tapered(head_pivot,Vector3(0,0.21,0),0.17,0.24,0.15,iron,0.6)
		block(head_pivot,Vector3(0,0.04,-0.2),Vector3(0.055,0.23,0.07),bronze,0.65)
	for side in [-1,1]:
		block(head_pivot,Vector3(side*0.085,0.07,-0.19),Vector3(0.06,0.045,0.025),Color("#e2af6f") if skeletal else Color("#211d24"))
		if not skeletal and not robed:block(head_pivot,Vector3(side*0.16,0.03,-0.10),Vector3(0.075,0.16,0.18),iron,0.6)
	left_arm=pivot(body,Vector3(-0.34,1.03,0))
	right_arm=pivot(body,Vector3(0.34,1.03,0))
	left_elbow=pivot(left_arm,Vector3(0,-0.25,0))
	right_elbow=pivot(right_arm,Vector3(0,-0.25,0))
	left_hand=pivot(left_elbow,Vector3(0,-0.22,0))
	right_hand=pivot(right_elbow,Vector3(0,-0.22,0))
	for arm in [left_arm,right_arm]:
		orb(arm,Vector3.ZERO,0.16,iron if not robed else cloth)
		tapered(arm,Vector3(0,-0.13,0),0.09,0.075,0.23,bone if skeletal else cloth)
		if not robed:
			tapered(arm,Vector3(0,-0.04,0),0.18,0.12,0.11,iron,0.6)
			block(arm,Vector3(0,-0.08,-0.12),Vector3(0.16,0.06,0.055),bronze,0.6)
	for elbow in [left_elbow,right_elbow]:
		orb(elbow,Vector3.ZERO,0.075,bone if skeletal else cloth)
		tapered(elbow,Vector3(0,-0.11,0),0.09,0.07,0.22,iron if not robed else cloth,0.35 if not robed else 0.0)
		tapered(elbow,Vector3(0,-0.18,0),0.085,0.09,0.045,bronze,0.5)
	for hand in [left_hand,right_hand]:orb(hand,Vector3.ZERO,0.07,skin if skeletal else iron)
	left_leg=pivot(body,Vector3(-0.15,0.48,0));right_leg=pivot(body,Vector3(0.15,0.48,0))
	left_knee=pivot(left_leg,Vector3(0,-0.23,0));right_knee=pivot(right_leg,Vector3(0,-0.23,0))
	left_foot=pivot(left_knee,Vector3(0,-0.20,0));right_foot=pivot(right_knee,Vector3(0,-0.20,0))
	for leg in [left_leg,right_leg]:tapered(leg,Vector3(0,-0.12,0),0.10,0.075,0.24,bone if skeletal else cloth)
	for knee in [left_knee,right_knee]:
		orb(knee,Vector3(0,0,-0.045),0.08,iron)
		tapered(knee,Vector3(0,-0.11,0),0.085,0.075,0.21,iron if not robed else cloth,0.3)
	for foot in [left_foot,right_foot]:block(foot,Vector3(0,-0.015,-0.065),Vector3(0.18,0.10,0.28),iron)
	mantle=pivot(body,Vector3(0,1.05,0.22))
	if robed or role=="ashen":
		var cape:=PrismMesh.new();cape.size=Vector3(0.52,0.73,0.12)
		var flap:=mesh(mantle,cape,Vector3(0,-0.38,0.07),cloth.darkened(0.22))
		flap.rotation.z=PI
		for side in [-1,1]:block(mantle,Vector3(side*0.18,-0.35,0.10),Vector3(0.035,0.56,0.025),bronze,0.2)
	if role in ["lector","ash_cultist","brine_oracle"]:
		tapered(right_hand,Vector3(0,0.05,-0.22),0.035,0.035,1.25,bronze,0.3)
		orb(right_hand,Vector3(0,0.69,-0.22),0.12,Color("#78a4ad"))
		for j in range(4):
			var angle:float=j*TAU/4
			tapered(right_hand,Vector3(cos(angle)*0.12,0.65,sin(angle)*0.12-0.22),0.0,0.035,0.22,bronze,0.65)
	elif role in ["ashen","grave_brute","tide_warden","vigile"]:
		tapered(right_hand,Vector3(0,-0.10,-0.16),0.048,0.048,0.76,Color("#544031"))
		var blade:=PrismMesh.new();blade.size=Vector3(0.46,0.31,0.14)
		var edge:=mesh(right_hand,blade,Vector3(0.11,-0.40,-0.16),iron,0.8);edge.rotation.z=PI/2
		block(right_hand,Vector3(-0.04,-0.38,-0.16),Vector3(0.15,0.2,0.18),bronze,0.7)
		var shield:=CylinderMesh.new();shield.top_radius=0.25;shield.bottom_radius=0.25;shield.height=0.075;shield.radial_segments=10
		var disc:=mesh(left_elbow,shield,Vector3(0,-0.10,-0.15),iron,0.65);disc.rotation.x=PI/2
		orb(left_elbow,Vector3(0,-0.10,-0.20),0.07,bronze)
	elif role in ["mournful_sacristan","hollow_regent","iron_archivist"]:
		tapered(right_hand,Vector3(0,-0.13,-0.15),0.11,0.26,0.4,bronze,0.8)
		for j in range(7):
			var angle:float=j*TAU/7.0
			tapered(head_pivot,Vector3(cos(angle)*0.20,0.37,sin(angle)*0.20),0.0,0.045,0.32,bronze,0.8)
	else:
		var blade:=PrismMesh.new();blade.size=Vector3(0.11,0.50,0.07)
		var dagger:=mesh(right_hand,blade,Vector3(0,-0.23,-0.15),iron,0.8);dagger.rotation.z=PI
		block(right_hand,Vector3(0,-0.02,-0.15),Vector3(0.16,0.045,0.08),bronze,0.6)
		block(left_hand,Vector3(0,-0.02,-0.1),Vector3(0.09,0.18,0.1),bronze,0.5)
	# Distinct class silhouettes and boss regalia; all details are included in the existing skinned material batches.
	match role:
		"vigile":
			block(body,Vector3(0,0.90,-0.32),Vector3(0.09,0.31,0.045),bronze,0.7)
			orb(left_elbow,Vector3(0,-0.10,-0.26),0.105,Color("#8bb8d1"))
			for j in range(5):block(head_pivot,Vector3((j-2)*0.065,0.26,-0.17),Vector3(0.035,0.13,0.08),iron,0.7)
		"ink_wraith":
			for j in range(3):tapered(mantle,Vector3((j-1)*0.14,-0.24,0.05),0.025,0.08,0.48,cloth)
		"iron_archivist":
			for j in range(6):tapered(head_pivot,Vector3(cos(j*TAU/6)*0.19,0.37,sin(j*TAU/6)*0.19),0.0,0.045,0.35,iron,0.8)
			orb(body,Vector3(0,0.92,-0.32),0.09,Color("#8bb8d1"))
		"ashen":
			for side in [-1,1]:
				var shoulder:Node3D=left_arm if side<0 else right_arm
				for j in range(3):
					block(shoulder,Vector3(side*(0.10+j*0.035),0.065-j*0.055,-0.015),Vector3(0.13,0.055,0.29),iron,0.65)
			for j in range(5):orb(body,Vector3((j-2)*0.075,0.55,-0.245),0.028,bronze)
		"lector","brine_oracle":
			for j in range(6):
				var angle:float=j*TAU/6.0
				orb(right_hand,Vector3(cos(angle)*0.16,0.69,sin(angle)*0.16-0.22),0.025,bronze)
			for j in range(3):block(body,Vector3(0,0.95-j*0.09,-0.285),Vector3(0.09,0.025,0.035),Color("#a1c2ce"))
		"nightwire","name_eater":
			for side in [-1,1]:
				var arm:Node3D=left_elbow if side<0 else right_elbow
				for j in range(3):block(arm,Vector3(side*0.064,-0.08-j*0.045,-0.08),Vector3(0.045,0.027,0.07),bronze,0.4)
			block(head_pivot,Vector3(0,-0.015,-0.195),Vector3(0.29,0.08,0.045),cloth.darkened(0.4))
		"tide_warden":
			for side in [-1,1]:
				for j in range(3):tapered(head_pivot,Vector3(side*(0.13+j*0.035),0.22+j*0.045,0),0.0,0.035,0.17,bronze,0.5)
		"hollow_regent","mournful_sacristan":
			for side in [-1,1]:
				var shoulder:Node3D=left_arm if side<0 else right_arm
				tapered(shoulder,Vector3(side*0.04,0.14,0),0.0,0.095,0.28,bronze,0.7)
				for j in range(3):orb(mantle,Vector3(side*0.19,-0.16-j*0.18,0.12),0.037,bronze)
			orb(body,Vector3(0,0.9,-0.31),0.065,Color("#9a607d"))
	for sign_value in [-1,1]:
		block(body,Vector3(sign_value*0.17,0.97,-0.29),Vector3(0.035,0.34,0.035),bronze,0.6)
		for j in range(3):orb(body,Vector3(sign_value*0.21,0.72+j*0.12,-0.29),0.025,bronze)
		if robed:
			block(body,Vector3(sign_value*0.15,0.35,-0.37),Vector3(0.06,0.5,0.035),bronze,0.2)
	bake_rig()

func animate(dt:float,moving:bool,attack:float,dodging:bool=false)->void:
	if body==null:return
	phase+=dt*(10 if moving else 2.2)
	if role=="crypt_bat":
		body.position.y=0.8+sin(phase)*0.06
		left_arm.rotation.z=sin(phase*1.6)*0.7
		right_arm.rotation.z=-sin(phase*1.6)*0.7
		sync_pose()
		return
	var stride:float=sin(phase)*(0.55 if moving else 0.035)
	var blend:float=1.0-exp(-dt*18.0)
	recoil=maxf(0.0,recoil-dt*3.5)
	left_leg.rotation.x=lerpf(left_leg.rotation.x,stride,blend);right_leg.rotation.x=lerpf(right_leg.rotation.x,-stride,blend)
	left_arm.rotation.x=lerpf(left_arm.rotation.x,-stride*0.6,blend)
	right_arm.rotation.x=lerpf(right_arm.rotation.x,stride*0.6-attack*1.8,blend)
	body.position.y=absf(sin(phase))*0.045 if moving else sin(phase)*0.014
	left_knee.rotation.x=lerpf(left_knee.rotation.x,maxf(0,-stride)*0.9,blend)
	right_knee.rotation.x=lerpf(right_knee.rotation.x,maxf(0,stride)*0.9,blend)
	left_foot.rotation.x=lerpf(left_foot.rotation.x,-left_knee.rotation.x*0.45,blend)
	right_foot.rotation.x=lerpf(right_foot.rotation.x,-right_knee.rotation.x*0.45,blend)
	left_elbow.rotation.x=lerpf(left_elbow.rotation.x,-0.25-attack*0.55,blend)
	right_elbow.rotation.x=lerpf(right_elbow.rotation.x,-0.4-attack*0.8,blend)
	head_pivot.rotation.x=lerpf(head_pivot.rotation.x,0.12*attack-recoil*0.22,blend)
	mantle.rotation.x=lerpf(mantle.rotation.x,0.13+0.12*sin(phase) if moving else 0.025*sin(phase),blend*0.5)
	body.rotation.x=lerpf(body.rotation.x,-0.26 if dodging else -0.07 if moving else recoil*0.18,blend)
	body.rotation.y=lerpf(body.rotation.y,attack*0.25,blend)

	sync_pose()

func gather_meshes(parent:Node3D,relative:Transform3D,bone:int,groups:Dictionary)->void:
	for child in parent.get_children():
		if child is MeshInstance3D:
			var material_key:String=str(child.material_override.get_instance_id())
			if not groups.has(material_key):
				var surface:=SurfaceTool.new()
				surface.begin(Mesh.PRIMITIVE_TRIANGLES)
				surface.set_material(child.material_override)
				groups[material_key]=surface
			var tool:SurfaceTool=groups[material_key]
			var transform:Transform3D=relative*child.transform
			var arrays:Array=child.mesh.surface_get_arrays(0)
			var vertices:PackedVector3Array=arrays[Mesh.ARRAY_VERTEX]
			var normals:PackedVector3Array=arrays[Mesh.ARRAY_NORMAL]
			var uvs:PackedVector2Array=arrays[Mesh.ARRAY_TEX_UV]
			var indices:PackedInt32Array=arrays[Mesh.ARRAY_INDEX]
			var count:int=indices.size() if not indices.is_empty() else vertices.size()
			for i in range(count):
				var idx:int=indices[i] if not indices.is_empty() else i
				var vertex:Vector3=transform*vertices[idx]
				tool.set_normal((transform.basis*normals[idx]).normalized())
				tool.set_uv(uvs[idx] if idx<uvs.size() else Vector2.ZERO)
				var blend:float=0
				if bone>0 and child.material_override.metallic<0.2 and role!="crypt_bat":
					var distance:float=vertex.distance_to(rig.get_bone_global_rest(bone).origin)
					blend=clampf(1.0-distance/0.18,0,1)*0.35
				tool.set_bones(PackedInt32Array([bone,maxi(0,rig.get_bone_parent(bone)),0,0]))
				tool.set_weights(PackedFloat32Array([1.0-blend,blend,0,0]))
				tool.add_vertex(vertex)

func bake_rig()->void:
	rig=Skeleton3D.new();rig.name="Rig";add_child(rig)
	driven.append(body)
	driven.append(left_arm);driven.append(right_arm)
	if role!="crypt_bat":
		driven.append_array([left_leg,right_leg,head_pivot,left_elbow,right_elbow,left_hand,right_hand,left_knee,right_knee,left_foot,right_foot,mantle])
	var names:Array=["body","left_arm","right_arm","left_leg","right_leg","head","left_elbow","right_elbow","left_hand","right_hand","left_knee","right_knee","left_foot","right_foot","mantle"]
	for i in range(driven.size()):
		rig.add_bone(names[i])
		if i>0:rig.set_bone_parent(i,driven.find(driven[i].get_parent()))
		rig.set_bone_rest(i,driven[i].transform)
	rig.reset_bone_poses()
	var combined:ArrayMesh
	if baked_meshes.has(role):combined=baked_meshes[role]
	else:
		var groups:Dictionary={}
		for i in range(driven.size()):
			var transform:Transform3D=rig.get_bone_global_rest(i)
			gather_meshes(driven[i],transform,i,groups)
		combined=ArrayMesh.new()
		for surface in groups.values():
			surface.generate_tangents()
			surface.index()
			surface.commit(combined)
		baked_meshes[role]=combined
	skinned=MeshInstance3D.new();skinned.name="Skin"
	skinned.mesh=combined;skinned.skin=rig.create_skin_from_rest_transforms()
	add_child(skinned);skinned.skeleton=NodePath("../Rig")
	skinned.custom_aabb=AABB(Vector3(-2,-0.5,-2),Vector3(4,3.8,4))
	body.hide()
	sync_pose()

func sync_pose()->void:
	if rig==null:return
	for i in range(driven.size()):
		rig.set_bone_pose_position(i,driven[i].position)
		rig.set_bone_pose_rotation(i,driven[i].quaternion)

func react_to_hit()->void:
	recoil=1.0
