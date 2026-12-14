extends Node3D
## Original procedural low-poly actor kit. Rigid-part animation, not skeletal skinning.
static var materials:Dictionary={}
var role:String=""
var body:Node3D
var right_arm:Node3D
var left_arm:Node3D
var left_leg:Node3D
var right_leg:Node3D
var phase:float=0
var previous:=Vector3.ZERO
var initialized:bool=false

static func material(color:Color,metal:float=0.0)->StandardMaterial3D:
	var key:String=color.to_html()+str(metal)
	if materials.has(key):return materials[key]
	var m:=StandardMaterial3D.new()
	m.albedo_color=color;m.metallic=metal;m.roughness=0.64 if metal>0 else 0.9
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
	s.top_radius=top;s.bottom_radius=bottom;s.height=height;s.radial_segments=7
	return mesh(parent,s,at,color,metal)

func orb(parent:Node3D,at:Vector3,radius:float,color:Color)->MeshInstance3D:
	var s:=SphereMesh.new()
	s.radius=radius;s.height=radius*2;s.radial_segments=8;s.rings=4
	return mesh(parent,s,at,color)

func configure(kind:String)->void:
	if role==kind:return
	role=kind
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
		"lector":cloth=Color("#344e66")
		"nightwire":cloth=Color("#344f42")
		"bone_thrall":cloth=Color("#504a3f");skin=bone
		"ash_cultist":cloth=Color("#6b3f36")
		"grave_brute":cloth=Color("#504b45");iron=Color("#4f5056")
		"mournful_sacristan":cloth=Color("#292635")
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
		return
	var robed:bool=role in ["lector","ash_cultist","mournful_sacristan"]
	var skeletal:bool=role=="bone_thrall"
	tapered(body,Vector3(0,0.8,0),0.28 if robed else 0.35,0.41 if robed else 0.23,0.66,cloth)
	if skeletal:
		for i in range(3):block(body,Vector3(0,0.7+i*0.13,-0.24),Vector3(0.4,0.065,0.08),bone)
	else:
		block(body,Vector3(0,1.02,-0.23),Vector3(0.42,0.24,0.10),iron,0.6)
		block(body,Vector3(0,0.55,0),Vector3(0.58,0.10,0.46),bronze,0.65)
		if robed:tapered(body,Vector3(0,0.36,0),0.24,0.43,0.65,cloth)
	orb(body,Vector3(0,1.29,0),0.22,skin)
	if robed:tapered(body,Vector3(0,1.39,0.035),0.08,0.27,0.38,cloth)
	else:tapered(body,Vector3(0,1.43,0),0.17,0.24,0.15,iron,0.6)
	for sign_value in [-1,1]:
		block(body,Vector3(sign_value*0.085,1.29,-0.19),Vector3(0.06,0.045,0.025),Color("#e2af6f") if skeletal else Color("#211d24"))
	left_arm=pivot(body,Vector3(-0.34,1.03,0))
	right_arm=pivot(body,Vector3(0.34,1.03,0))
	for arm in [left_arm,right_arm]:
		orb(arm,Vector3.ZERO,0.16,iron if not robed else cloth)
		block(arm,Vector3(0,-0.23,0),Vector3(0.16,0.37,0.16),bone if skeletal else cloth)
		block(arm,Vector3(0,-0.40,0),Vector3(0.18,0.16,0.18),iron,0.35)
	left_leg=pivot(body,Vector3(-0.15,0.48,0));right_leg=pivot(body,Vector3(0.15,0.48,0))
	for leg in [left_leg,right_leg]:
		block(leg,Vector3(0,-0.20,0),Vector3(0.15,0.38,0.16),bone if skeletal else cloth)
		block(leg,Vector3(0,-0.43,-0.07),Vector3(0.20,0.15,0.3),iron)
	if role in ["lector","ash_cultist"]:
		tapered(right_arm,Vector3(0,-0.27,-0.22),0.035,0.035,1.25,bronze,0.3)
		orb(right_arm,Vector3(0,0.35,-0.22),0.12,Color("#78a4ad"))
	elif role=="ashen" or role=="grave_brute":
		block(right_arm,Vector3(0,-0.52,-0.18),Vector3(0.08,0.77,0.08),Color("#544031"))
		block(right_arm,Vector3(0,-0.85,-0.18),Vector3(0.36,0.22,0.16),iron,0.8)
		block(left_arm,Vector3(0,-0.24,-0.15),Vector3(0.28,0.32,0.08),bronze,0.65)
	elif role=="mournful_sacristan":
		tapered(right_arm,Vector3(0,-0.55,-0.15),0.11,0.26,0.4,bronze,0.8)
		for j in range(5):
			var angle:float=j*TAU/5.0
			tapered(body,Vector3(cos(angle)*0.20,1.59,sin(angle)*0.20),0.0,0.055,0.32,bronze,0.8)
	else:
		block(right_arm,Vector3(0,-0.55,-0.15),Vector3(0.065,0.53,0.11),iron,0.8)
		block(left_arm,Vector3(0,-0.46,-0.1),Vector3(0.09,0.18,0.1),bronze,0.5)

func animate(dt:float,moving:bool,attack:float,dodging:bool=false)->void:
	if body==null:return
	phase+=dt*(10 if moving else 2.2)
	if role=="crypt_bat":
		body.position.y=0.8+sin(phase)*0.06
		left_arm.rotation.z=sin(phase*1.6)*0.7
		right_arm.rotation.z=-sin(phase*1.6)*0.7
		return
	var stride:float=sin(phase)*(0.55 if moving else 0.035)
	left_leg.rotation.x=stride;right_leg.rotation.x=-stride
	left_arm.rotation.x=-stride*0.6
	right_arm.rotation.x=stride*0.6-attack*1.8
	body.position.y=absf(sin(phase))*0.045 if moving else sin(phase)*0.014
	body.rotation.x=-0.26 if dodging else -0.07 if moving else 0.0
