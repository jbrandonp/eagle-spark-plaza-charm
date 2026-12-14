extends SceneTree
const Catalog=preload("res://scripts/sim/catalog.gd")
const Design=preload("res://scripts/sim/design.gd")
func _initialize()->void:
	var catalog:=Catalog.read_catalog()
	var design:Dictionary=JSON.parse_string(FileAccess.get_file_as_string("res://data/design_v3.json"))
	var rng:=RandomNumberGenerator.new()
	rng.seed=1234
	var results:Array=[]
	var invalid:int=0
	for rank in ["normal","elite","guardian","boss"]:
		for mf in [0,75,150]:
			var weights:=Design.rarity_weights(rank,mf,design)
			var counts:Array[int]=[0,0,0,0,0]
			for i in range(10000):
				var r:float=rng.randf()
				var rarity:int=weights.size()-1
				for j in range(weights.size()):
					r-=weights[j]
					if r<0:rarity=j;break
				counts[rarity]+=1
				if i<1000:
					var item:=Catalog.make_item(catalog,rng,rarity,1+i%20)
					if not Catalog.valid_item(catalog,item):invalid+=1
			results.append({"rank":rank,"mf":mf,"counts":counts,"expected":weights})
	var dir:String=ProjectSettings.globalize_path("res://../qa-artifacts")
	DirAccess.make_dir_recursive_absolute(dir)
	var file:=FileAccess.open(dir+"/godot-balance.json",FileAccess.WRITE)
	if file!=null:file.store_string(JSON.stringify({"rolls":120000,"items_validated":12000,"invalid_items":invalid,"distributions":results},"  "))
	print("BALANCE ",JSON.stringify({"rolls":120000,"items_validated":12000,"invalid_items":invalid,"distributions":results}))
	quit(1 if invalid>0 else 0)
