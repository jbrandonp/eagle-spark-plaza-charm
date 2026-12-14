extends RefCounted
## Native item and skill catalog; derived from the web V3 definitions.
const SLOTS = ["weapon","offhand","helm","chest","gloves","boots","amulet","ring1","ring2"]
const Relics=preload("res://scripts/sim/relics.gd")

static func read_catalog()->Dictionary:
	var result:Dictionary=JSON.parse_string(FileAccess.get_file_as_string("res://data/catalog.json"))
	var extra:Dictionary=JSON.parse_string(FileAccess.get_file_as_string("res://data/native_classes.json"))
	result["skills"].append_array(extra["skills"])
	result["starter"].merge(extra["starter"])
	return result

static func by_id(rows:Array,id:String)->Dictionary:
	for row in rows:
		if row["id"]==id:return row
	return {}

static func make_item(c:Dictionary,rng:RandomNumberGenerator,rarity:int,ilvl:int,preferred:String="")->Dictionary:
	var base:Dictionary=c["bases"][rng.randi_range(0,c["bases"].size()-1)]
	var unique_id:String=""
	if rarity==4:
		var u:Dictionary=c["uniques"][rng.randi_range(0,c["uniques"].size()-1)]
		if preferred!="" and rng.randf()<0.65:u=by_id(c["uniques"],preferred)
		base=by_id(c["bases"],u["baseId"])
		unique_id=u["id"]
	var rolls:Array=[]
	var families:Array=[]
	var count:int=0 if rarity==0 or rarity==4 else (2 if rng.randf()<0.2 else 1) if rarity==1 else rng.randi_range(3,4) if rarity==2 else 4
	for i in range(count):
		var pool:Array=[]
		for a in c["affixes"]:
			if families.has(a["family"]):continue
			if rarity==1 and count==2 and a["kind"]!=("prefix" if i==0 else "suffix"):continue
			pool.append(a)
		var a:Dictionary=pool[rng.randi_range(0,pool.size()-1)]
		var tier:int=mini(a["tiers"].size()-1,(0 if ilvl<6 else 1 if ilvl<12 else 2)+(1 if rarity==3 else 0))
		var limits:Array=a["tiers"][tier]
		rolls.append({"id":a["id"],"value":rng.randi_range(int(limits[0]),int(limits[1]))})
		families.append(a["family"])
	var name:String=base["name"] if unique_id=="" else by_id(c["uniques"],unique_id)["name"]
	return {"baseId":base["id"],"name":name,"rarity":rarity,"ilvl":ilvl,"affixes":rolls,"uniqueId":unique_id,"power":1.0}

static func valid_item(c:Dictionary,it:Variant)->bool:
	if not it is Dictionary or not it.get("baseId") is String or by_id(c["bases"],it["baseId"]).is_empty():return false
	if not it.get("rarity") is float and not it.get("rarity") is int:return false
	if int(it["rarity"])<0 or int(it["rarity"])>4 or float(it["rarity"])!=int(it["rarity"]) or not it.get("affixes") is Array or it["affixes"].size()>4:return false
	var ilvl:Variant=it.get("ilvl")
	if not (ilvl is float or ilvl is int) or not is_finite(float(ilvl)) or float(ilvl)!=int(ilvl) or int(ilvl)<1 or int(ilvl)>100:return false
	var rarity:int=int(it["rarity"])
	var n:int=it["affixes"].size()
	if (rarity in [0,4] and n!=0) or (rarity==1 and n not in [1,2]) or (rarity==2 and n not in [3,4]) or (rarity==3 and n!=4):return false
	var families:Array=[]
	for roll in it["affixes"]:
		if not roll is Dictionary or not roll.get("id") is String:return false
		var a:=by_id(c["affixes"],roll["id"])
		if a.is_empty() or families.has(a["family"]):return false
		var v:Variant=roll.get("value")
		if not (v is int or v is float) or not is_finite(float(v)) or float(v)!=int(v) or float(v)<float(a["tiers"][0][0]) or float(v)>float(a["tiers"].back()[1]):return false
		families.append(a["family"])
	if it.has("sigil") and not Relics.valid_inscription(it,by_id(c["bases"],it["baseId"])):return false
	var unique_id:String=str(it.get("uniqueId",""))
	if rarity==4 and unique_id=="":return false
	if unique_id!="":
		var u:=by_id(c["uniques"],unique_id)
		if u.is_empty() or u["baseId"]!=it["baseId"] or int(it["rarity"])!=4:return false
	return true

static func derive(c:Dictionary,cls:Dictionary,equipment:Dictionary)->Dictionary:
	var attrs:Dictionary=cls["attrs"].duplicate()
	var out:Dictionary={"hp":0.0,"mana":0.0,"armor":0.0,"move":0.0,"ias":0.0,"crit":0.0,"mf":0.0,"thorns":0.0,"firePct":0.0,"flat":{},"res":{},"tags":["unarmed"],"range":1.4,"aps":1.3,"damage":3.0,"dmin":2.0,"dmax":4.0,"uniques":[],"active":[]}
	var pending:Array=SLOTS.filter(func(s:String)->bool:return equipment.has(s))
	var progress:bool=true
	while progress:
		progress=false
		for slot in pending.duplicate():
			var it:Dictionary=equipment[slot]
			if not valid_item(c,it):continue
			var b:=by_id(c["bases"],it["baseId"])
			var req:Dictionary=b["req"]
			if req.keys().any(func(k:String)->bool:return float(attrs.get(k,0))<float(req[k])):continue
			pending.erase(slot)
			out["active"].append(slot)
			progress=true
			for r in it["affixes"]:
				var a:=by_id(c["affixes"],r["id"])
				if a["stat"]=="attr":attrs[a["attr"]]+=float(r["value"])
	for slot in out["active"]:
		var it:Dictionary=equipment[slot]
		var b:=by_id(c["bases"],it["baseId"])
		for key in ["armor","mana","firePct","move"]:out[key]+=float(b[key])
		if slot=="weapon":
			out["tags"]=b["tags"]
			out["range"]=b["range"]
			out["aps"]=b["aps"]
			out["dmin"]=float(b["dmg"][0]);out["dmax"]=float(b["dmg"][1])
			out["damage"]=(float(b["dmg"][0])+float(b["dmg"][1]))/2.0
		if str(it.get("uniqueId",""))!="":out["uniques"].append(it["uniqueId"])
		for r in it["affixes"]:
			var a:=by_id(c["affixes"],r["id"])
			var v:float=float(r["value"])
			match a["stat"]:
				"flat","resist":
					var key:String="flat" if a["stat"]=="flat" else "res"
					out[key][a["damage"]]=float(out[key].get(a["damage"],0))+v*(0.01 if key=="res" else 1.0)
				"ias","move","crit":out[a["stat"]]+=v/100.0
				"armor","hp","mana","mf","thorns":out[a["stat"]]+=v
	Relics.apply_sets(c,equipment,out)
	out["attrs"]=attrs
	return out

# Upgrade preserves the base; legendary artifacts cannot be destroyed or rerolled.
static func promote(c:Dictionary,rng:RandomNumberGenerator,it:Dictionary)->Dictionary:
	if not valid_item(c,it) or int(it["rarity"])>1:return {}
	var result:Dictionary=it.duplicate(true)
	var target:int=int(it["rarity"])+1
	var rolled:=make_item(c,rng,target,int(it["ilvl"]))
	result["rarity"]=target
	result["affixes"]=rolled["affixes"]
	return result

static func enchant(c:Dictionary,rng:RandomNumberGenerator,it:Dictionary,index:int)->Dictionary:
	if not valid_item(c,it) or int(it["rarity"]) not in [1,2,3] or index<0 or index>=it["affixes"].size():return {}
	var result:Dictionary=it.duplicate(true)
	var families:Array=[]
	for i in range(it["affixes"].size()):
		if i!=index:families.append(by_id(c["affixes"],it["affixes"][i]["id"])["family"])
	var pool:Array=c["affixes"].filter(func(a:Dictionary)->bool:return not families.has(a["family"]))
	var chosen:Dictionary=pool[rng.randi_range(0,pool.size()-1)]
	var tier:int=mini(chosen["tiers"].size()-1,(0 if int(it["ilvl"])<6 else 1 if int(it["ilvl"])<12 else 2)+(1 if int(it["rarity"])==3 else 0))
	var bounds:Array=chosen["tiers"][tier]
	result["affixes"][index]={"id":chosen["id"],"value":rng.randi_range(int(bounds[0]),int(bounds[1]))}
	return result
