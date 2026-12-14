extends RefCounted
## Optional crafted sigils. No existing item rolls or campaign RNG are changed.
const SETS:Dictionary={
	"ward":{"name":"Garde du registre","two":{"armor":12.0},"three":{"hp":18.0}},
	"choir":{"name":"Chœur des cendres","two":{"mana":14.0},"three":{"res":{"fire":0.08,"cold":0.08}}},
	"thread":{"name":"Fil du silence","two":{"ias":0.05},"three":{"move":0.05}}
}
const SLOTS:Array[String]=["helm","chest","gloves","boots","amulet"]
const GOLD:int=70
const ESSENCE:int=12
const MIN_LEVEL:int=7
static func valid_inscription(it:Dictionary,base:Dictionary)->bool:
	return it.get("sigil") is String and SETS.has(it["sigil"]) and base.get("slot","") in SLOTS and int(it.get("ilvl",0))>=MIN_LEVEL and int(it.get("rarity",0)) in [2,3]
static func inscribe(it:Dictionary,base:Dictionary,id:String)->Dictionary:
	if it.has("sigil"):return {}
	var result:Dictionary=it.duplicate(true);result["sigil"]=id
	return result if valid_inscription(result,base) else {}
static func apply_bonus(out:Dictionary,bonus:Dictionary)->void:
	for key in bonus:
		if key=="res":
			for element in bonus[key]:out["res"][element]=float(out["res"].get(element,0))+float(bonus[key][element])
		else:out[key]=float(out.get(key,0))+float(bonus[key])
static func apply_sets(_catalog:Dictionary,equipment:Dictionary,out:Dictionary)->void:
	var counts:Dictionary={}
	for slot in out["active"]:
		var id:String=str(equipment[slot].get("sigil",""))
		if SETS.has(id):counts[id]=int(counts.get(id,0))+1
	out["sets"]=counts
	for id in counts:
		if int(counts[id])>=2:apply_bonus(out,SETS[id]["two"])
		if int(counts[id])>=3:apply_bonus(out,SETS[id]["three"])
