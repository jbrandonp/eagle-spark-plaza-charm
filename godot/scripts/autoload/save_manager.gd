extends Node
## Native local save envelope; previous valid slot retained as a fallback.
const SLOT_PATH: String = "user://saves/slot0.json"
const BACKUP_PATH: String = "user://saves/slot0.backup.json"
const TEMP_PATH: String = "user://saves/slot0.tmp"

func encode(snapshot:Dictionary)->String:
	var payload:String=JSON.stringify(snapshot)
	return JSON.stringify({"version":1,"payload":payload,"checksum":payload.sha256_text()})

func decode(raw:String)->Dictionary:
	var envelope:Variant=JSON.parse_string(raw)
	if not envelope is Dictionary or int(envelope.get("version",0))!=1:return {}
	var payload:Variant=envelope.get("payload")
	if not payload is String or payload.sha256_text()!=envelope.get("checksum"):return {}
	var result:Variant=JSON.parse_string(payload)
	return result if result is Dictionary else {}

func read_path(path:String)->Dictionary:
	if not FileAccess.file_exists(path):return {}
	var file:=FileAccess.open(path,FileAccess.READ)
	if file==null or file.get_length()>4*1024*1024:return {}
	return decode(file.get_as_text())

func read_slot()->Dictionary:
	var snapshot:=read_path(SLOT_PATH)
	return read_path(BACKUP_PATH) if snapshot.is_empty() else snapshot

func write_slot(snapshot:Dictionary)->bool:
	if DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path("user://saves"))!=OK:return false
	var file:=FileAccess.open(TEMP_PATH,FileAccess.WRITE)
	if file==null:return false
	file.store_string(encode(snapshot))
	file.flush()
	file.close()
	if read_path(TEMP_PATH).is_empty():return false
	var final_path:String=ProjectSettings.globalize_path(SLOT_PATH)
	var backup:String=ProjectSettings.globalize_path(BACKUP_PATH)
	var temp:String=ProjectSettings.globalize_path(TEMP_PATH)
	if not read_path(SLOT_PATH).is_empty():
		if FileAccess.file_exists(BACKUP_PATH):DirAccess.remove_absolute(backup)
		if DirAccess.rename_absolute(final_path,backup)!=OK:return false
	elif FileAccess.file_exists(SLOT_PATH):DirAccess.remove_absolute(final_path)
	if DirAccess.rename_absolute(temp,final_path)!=OK:
		if FileAccess.file_exists(BACKUP_PATH):DirAccess.copy_absolute(backup,final_path)
		return false
	return true

func read_candidates()->Array[Dictionary]:
	var candidates:Array[Dictionary]=[]
	for path in [SLOT_PATH,BACKUP_PATH]:
		var data:=read_path(path)
		if not data.is_empty():candidates.append(data)
	return candidates
