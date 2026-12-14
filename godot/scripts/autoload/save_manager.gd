extends Node
## Native local save envelope; previous valid slot retained as a fallback.
const SLOT_PATH: String = "user://saves/slot0.json"
const BACKUP_PATH: String = "user://saves/slot0.backup.json"
const TEMP_PATH: String = "user://saves/slot0.tmp"
const SLOT_COUNT:int=3
const MAX_SAVE_BYTES:int=4*1024*1024
const Expedition=preload("res://scripts/sim/expedition.gd")
const Portable=preload("res://scripts/sim/portable.gd")
var active_slot:int=0

func slot_path(index:int,kind:String="")->String:
	return "user://saves/slot%d%s.json"%[clampi(index,0,SLOT_COUNT-1),kind]

func select_slot(index:int)->void:
	active_slot=clampi(index,0,SLOT_COUNT-1)

func slot_summary(index:int)->Dictionary:
	var row:=read_path(slot_path(index))
	if row.is_empty():row=read_path(slot_path(index,".backup"))
	return {"class":row.get("class",""),"floor":row.get("floor",0),"level":row.get("level",0),"seed":row.get("seed",""),"occupied":not row.is_empty()}

func encode(snapshot:Dictionary)->String:
	var payload:String=JSON.stringify(snapshot)
	return JSON.stringify({"version":1,"payload":payload,"checksum":payload.sha256_text()})

func decode(raw:String)->Dictionary:
	if raw.length()>MAX_SAVE_BYTES:return {}
	var envelope:Variant=JSON.parse_string(raw)
	if not envelope is Dictionary:return {}
	var version:Variant=envelope.get("version")
	if not (version is int or version is float) or version!=1:return {}
	var payload:Variant=envelope.get("payload")
	if not payload is String or payload.length()>4*1024*1024 or not envelope.get("checksum") is String or payload.sha256_text()!=envelope.get("checksum"):return {}
	var result:Variant=JSON.parse_string(payload)
	if not result is Dictionary:return {}
	if not result.get("class") is String or result["class"] not in ["ashen","lector","nightwire","vigile"]:return {}
	if not result.get("seed") is String or not result["seed"].is_valid_int():return {}
	return result

func read_path(path:String)->Dictionary:
	if not FileAccess.file_exists(path):return {}
	var file:=FileAccess.open(path,FileAccess.READ)
	if file==null or file.get_length()>4*1024*1024:return {}
	return decode(file.get_as_text())

func read_slot()->Dictionary:
	var snapshot:=read_path(slot_path(active_slot))
	return read_path(slot_path(active_slot,".backup")) if snapshot.is_empty() else snapshot

func write_slot(snapshot:Dictionary)->bool:
	if DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path("user://saves"))!=OK:return false
	var main_path:String=slot_path(active_slot)
	var backup_path:String=slot_path(active_slot,".backup")
	var temp_path:String=main_path+".tmp"
	var file:=FileAccess.open(temp_path,FileAccess.WRITE)
	if file==null:return false
	file.store_string(encode(snapshot))
	file.flush()
	file.close()
	if read_path(temp_path).is_empty():
		DirAccess.remove_absolute(ProjectSettings.globalize_path(temp_path));return false
	var final_path:String=ProjectSettings.globalize_path(main_path)
	var backup:String=ProjectSettings.globalize_path(backup_path)
	var temp:String=ProjectSettings.globalize_path(temp_path)
	if not read_path(main_path).is_empty():
		if FileAccess.file_exists(backup_path):DirAccess.remove_absolute(backup)
		if DirAccess.rename_absolute(final_path,backup)!=OK:return false
	elif FileAccess.file_exists(main_path):DirAccess.remove_absolute(final_path)
	if DirAccess.rename_absolute(temp,final_path)!=OK:
		if FileAccess.file_exists(backup_path):DirAccess.copy_absolute(backup,final_path)
		return false
	return true

func validated_sim(snapshot:Dictionary)->RefCounted:
	if snapshot.is_empty():return null
	var cls:Variant=snapshot.get("class")
	var seed:Variant=snapshot.get("seed")
	if not cls is String or cls not in ["ashen","lector","nightwire","vigile"] or not seed is String or not seed.is_valid_int():return null
	var data:Dictionary={}
	for name in ["campaign","balance","design_v3","classes","floors","lore","story"]:
		data[name]=JSON.parse_string(FileAccess.get_file_as_string("res://data/"+name+".json"))
	var candidate:=Expedition.new(data["campaign"],data["balance"],data["design_v3"],data["classes"],data["floors"],cls,seed.to_int())
	candidate.lore_data=data["lore"]
	candidate.story=data["story"]
	return candidate if candidate.restore(snapshot) else null

func import_slot(raw:String)->bool:
	var snapshot:=decode(raw.strip_edges())
	var candidate:=validated_sim(snapshot)
	if candidate==null:candidate=Portable.import_run(raw.strip_edges())
	if candidate==null or candidate.outcome=="dead":return false
	return write_slot(candidate.snapshot())

func export_slot()->String:
	for snapshot in read_candidates():
		if validated_sim(snapshot)!=null:return encode(snapshot)
	return ""

func read_candidates()->Array[Dictionary]:
	var candidates:Array[Dictionary]=[]
	for path in [slot_path(active_slot),slot_path(active_slot,".backup")]:
		var data:=read_path(path)
		if not data.is_empty():candidates.append(data)
	return candidates
