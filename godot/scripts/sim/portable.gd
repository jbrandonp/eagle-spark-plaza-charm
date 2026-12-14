extends RefCounted
## Common checkpoint only. Exact native save remains independent.
const Catalog=preload("res://scripts/sim/catalog.gd")
const Expedition=preload("res://scripts/sim/expedition.gd")
const FORMAT="sota-checkpoint-v1"
const RARITIES=["normal","magic","rare","epic","legendary"]
static func integer(v:Variant,lo:int,hi:int)->bool:
	return (v is int or v is float) and is_finite(float(v)) and float(v)==floorf(float(v)) and float(v)>=lo and float(v)<=hi
static func item_out(it:Dictionary)->Dictionary:
	var row:Dictionary={"baseId":it["baseId"],"rarity":RARITIES[int(it["rarity"])],"ilvl":it["ilvl"],"affixes":it["affixes"],"uniqueId":null if it.get("uniqueId","")=="" else it["uniqueId"]}
	if it.has("sigil"):row["sigil"]=it["sigil"]
	return row
static func item_in(catalog:Dictionary,it:Variant)->Dictionary:
	if not it is Dictionary or not it.get("baseId") is String or not it.get("rarity") is String or not RARITIES.has(it["rarity"]):return {}
	var base:=Catalog.by_id(catalog["bases"],it["baseId"])
	if base.is_empty():return {}
	var u:Variant=it.get("uniqueId")
	if u!=null and not u is String:return {}
	var row:Dictionary={"baseId":it["baseId"],"rarity":RARITIES.find(it["rarity"]),"ilvl":it.get("ilvl"),"affixes":it.get("affixes"),"uniqueId":"" if u==null else u,"power":1.0,"name":base["name"]}
	if u!=null:
		var unique:=Catalog.by_id(catalog["uniques"],u)
		if unique.is_empty():return {}
		row["name"]=unique["name"]
	if it.has("sigil"):row["sigil"]=it["sigil"]
	return row if Catalog.valid_item(catalog,row) else {}
static func export_run(run:RefCounted)->String:
	if run==null or run.outcome!="play" or not run.at_forge() or run.floor_kills!=0 or not run.drops.is_empty() or run.contract_id!="" or run.objective_dead or run.chest_opened or run.shrine_used:return ""
	for e in run.enemies:
		if float(e["hp"])<float(e["max_hp"]):return ""
	for key in run.rewarded:
		if str(key).begins_with(str(run.floor_index)+":"):return ""
	var equipment:Dictionary={}
	for slot in run.equipment:equipment["ring" if slot=="ring1" else slot]=item_out(run.equipment[slot])
	var inventory:Array=[];var stash:Array=[]
	for it in run.inventory:inventory.append(item_out(it))
	for it in run.stash:stash.append(item_out(it))
	var p:Dictionary={"classId":run.class_id,"seed":run.seed_value,"floor":run.floor_index,"tier":run.challenge_tier,"highest":run.highest_challenge,"level":run.level,"xp":run.xp,"gold":run.gold,"protectedGold":run.protected_gold,"essence":run.essence,"skillPoints":run.skill_points,"ranks":run.ranks,"bar":run.selected_skills,"equipment":equipment,"inventory":inventory,"stash":stash,"specialization":run.specialization,"completed":run.completed_chapters,"lore":run.lore_seen,"bestiary":run.bestiary,"potions":run.potions}
	if not integer(p["seed"],1,9007199254740991):return ""
	var payload:String=JSON.stringify(p)
	return JSON.stringify({"format":FORMAT,"payload":payload,"checksum":payload.sha256_text()})
static func decode(raw:String)->Dictionary:
	if raw.length()>4000000:return {}
	var envelope:Variant=JSON.parse_string(raw)
	if not envelope is Dictionary or envelope.get("format")!=FORMAT or not envelope.get("payload") is String or envelope["payload"].sha256_text()!=envelope.get("checksum"):return {}
	var p:Variant=JSON.parse_string(envelope["payload"])
	return p if p is Dictionary else {}
static func data(name:String)->Variant:
	return JSON.parse_string(FileAccess.get_file_as_string("res://data/"+name+".json"))
static func import_run(raw:String)->RefCounted:
	var p:=decode(raw)
	if p.is_empty() or p.get("classId") not in ["ashen","lector","nightwire","vigile"]:return null
	var cls:String=p["classId"]
	for key in ["seed","floor","tier","highest","level","xp","gold","protectedGold","essence","skillPoints"]:
		var bounds:Dictionary={"seed":[1,9007199254740991],"floor":[1,10],"tier":[0,20],"highest":[0,20],"level":[1,30],"xp":[0,1000000000],"gold":[0,1000000000],"protectedGold":[0,1000000000],"essence":[0,1000000],"skillPoints":[0,29]}
		if not integer(p.get(key),bounds[key][0],bounds[key][1]):return null
	if p["highest"]>p["tier"] or (p["tier"]>0 and (p["floor"]<7 or p["floor"]>8 or p["highest"]>=p["tier"])):return null
	var run:=Expedition.new(data("campaign"),data("balance"),data("design_v3"),data("classes"),data("floors"),cls,int(p["seed"]))
	run.lore_data=data("lore");run.story=data("story");run.load_epilogue()
	var catalog:Dictionary=run.catalog
	if not p.get("ranks") is Dictionary or not p.get("bar") is Array or p["bar"].size()!=2:return null
	var total:int=int(p["skillPoints"])
	for id in p["ranks"]:
		if not id is String:return null
		var skill:=Catalog.by_id(catalog["skills"],id)
		if skill.is_empty() or skill["classId"]!=cls or not integer(p["ranks"][id],1,int(skill["maxRank"])) or p["level"]<skill["unlock"]:return null
		total+=int(p["ranks"][id])
	if total>int(p["level"])+1:return null
	for id in p["bar"]:
		if not id is String:return null
		var skill:=Catalog.by_id(catalog["skills"],id)
		if skill.is_empty() or skill["passive"]!="" or int(p["ranks"].get(id,0))<1:return null
	if not p.get("equipment") is Dictionary:return null
	var equipment:Dictionary={}
	for key in p["equipment"]:
		var slot:String="ring1" if key=="ring" else str(key)
		var it:=item_in(catalog,p["equipment"][key])
		if key=="ring1" or not Catalog.SLOTS.has(slot) or it.is_empty():return null
		var b:=Catalog.by_id(catalog["bases"],it["baseId"])
		if b["slot"]!=slot and not (b["slot"]=="ring" and slot in ["ring1","ring2"]):return null
		equipment[slot]=it
	for name in ["inventory","stash"]:
		var values:Variant=p.get(name)
		if not values is Array or values.size()>(40 if name=="inventory" else 60):return null
		for value in values:
			var it:=item_in(catalog,value)
			if it.is_empty():return null
			if name=="inventory":run.inventory.append(it)
			else:run.stash.append(it)
	if not p.get("specialization") is String:return null
	if p["specialization"]!="":
		var spec:=Catalog.by_id(run.crafting["specializations"],p["specialization"])
		if spec.is_empty() or spec["classId"]!=cls or p["level"]<spec["unlock"]:return null
		var invested:int=0
		for id in p["ranks"]:
			if Catalog.by_id(catalog["skills"],id)["tree"]==spec["tree"]:invested+=int(p["ranks"][id])
		if invested<3:return null
	if not p.get("completed") is Array or p["completed"].size()>10 or not p.get("lore") is Array or p["lore"].size()>18 or not p.get("bestiary") is Dictionary:return null
	for n in p["completed"]:
		if not integer(n,1,10) or run.completed_chapters.has(int(n)):return null
		run.completed_chapters.append(int(n))
	for id in p["lore"]:
		if not id is String or Catalog.by_id(run.lore_data,id).is_empty():return null
		if not run.lore_seen.has(id):run.lore_seen.append(id)
	for id in p["bestiary"]:
		if not run.rules["enemies"].has(id) or not integer(p["bestiary"][id],0,1000000):return null
		run.bestiary[id]=int(p["bestiary"][id])
		run.kills+=int(p["bestiary"][id])
	if not p.get("potions") is Array or p["potions"].size()!=2 or not integer(p["potions"][0],0,20) or not integer(p["potions"][1],0,20):return null
	run.level=int(p["level"]);run.xp=int(p["xp"]);run.skill_points=int(p["skillPoints"]);run.attribute_points=3*(run.level-1)
	run.gold=int(p["gold"]);run.protected_gold=int(p["protectedGold"]);run.essence=int(p["essence"]);run.specialization=p["specialization"]
	run.equipment=equipment;run.ranks=p["ranks"].duplicate();run.selected_skills=p["bar"].duplicate();run.potions.assign([int(p["potions"][0]),int(p["potions"][1])])
	run.challenge_tier=int(p["tier"]);run.highest_challenge=int(p["highest"]);run.refresh_gear();run.load_floor(int(p["floor"]))
	if run.kills>0:run.unlock_achievement("first_blood")
	if run.kills>=100:run.unlock_achievement("hundred")
	if run.completed_chapters.has(4):run.unlock_achievement("act1")
	if run.completed_chapters.has(8) or run.challenge_tier>0:run.unlock_achievement("act3")
	if run.completed_chapters.has(10):run.unlock_achievement("act4")
	if run.highest_challenge>=10:run.unlock_achievement("tier10")
	if run.highest_challenge>=20:run.unlock_achievement("tier20")
	run.message="Point de reprise transféré. Répartis tes attributs."
	return run
