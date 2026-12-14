extends RefCounted
## Native deterministic graybox generator. Uses the web design grammar,
## not byte-for-byte identical geometry. No scene dependencies.
const SIZE: int = 48
const DIRS: Array[Vector2i] = [Vector2i.RIGHT,Vector2i.DOWN,Vector2i.LEFT,Vector2i.UP]

static func index(p: Vector2i) -> int:
	return p.y * SIZE + p.x

static func inside(p: Vector2i) -> bool:
	return p.x >= 0 and p.y >= 0 and p.x < SIZE and p.y < SIZE

static func walkable(tiles: PackedByteArray, p: Vector2i) -> bool:
	return inside(p) and tiles[index(p)] == 1

static func grid_transform(p: Vector2i, turn: int, mirror: bool) -> Vector2i:
	if mirror:
		p.x = 2 - p.x
	for i in range(turn):
		p = Vector2i(2-p.y,p.x)
	return p

static func carve_line(tiles: PackedByteArray, a: Vector2i, b: Vector2i) -> void:
	var p := a
	while p.x != b.x:
		tiles[index(p)] = 1
		p.x += signi(b.x-p.x)
	while p.y != b.y:
		tiles[index(p)] = 1
		p.y += signi(b.y-p.y)
	tiles[index(b)] = 1

static func generate(run_seed: int, floor_index: int, floors: Array, mutator:String="") -> Dictionary:
	assert(floor_index >= 1 and floor_index <= floors.size())
	var def: Dictionary = floors[floor_index-1]
	var rng := RandomNumberGenerator.new()
	rng.seed = hash("%d:%s" % [run_seed,def["id"]])
	var count := rng.randi_range(int(def["rooms"][0]),int(def["rooms"][1]))
	var snake: Array[Vector2i] = [Vector2i(0,0),Vector2i(1,0),Vector2i(2,0),Vector2i(2,1),Vector2i(1,1),Vector2i(0,1),Vector2i(0,2),Vector2i(1,2),Vector2i(2,2)]
	var turn := rng.randi_range(0,3)
	var mirror := rng.randf()<0.5
	var occupied: Array[Vector2i] = []
	var edges: Array[Vector2i] = []
	var spine := rng.randi_range(4,5)
	for i in range(spine):
		occupied.append(grid_transform(snake[i],turn,mirror))
		if i>0: edges.append(Vector2i(i-1,i))
	while occupied.size()<count:
		var options: Array[Dictionary] = []
		for i in range(occupied.size()):
			for dir in DIRS:
				var p: Vector2i = occupied[i]+dir
				if p.x>=0 and p.y>=0 and p.x<3 and p.y<3 and not occupied.has(p):
					options.append({"p":p,"parent":i})
		var choice: Dictionary = options[rng.randi_range(0,options.size()-1)]
		edges.append(Vector2i(int(choice["parent"]),occupied.size()))
		occupied.append(choice["p"])
	var boss_id := spine-1
	var tiles := PackedByteArray()
	tiles.resize(SIZE*SIZE)
	var rooms: Array[Dictionary] = []
	var spawns: Array[Dictionary] = []
	for i in range(count):
		var c: Vector2i = occupied[i]*16+Vector2i(8,8)
		var radius := 5 if i==boss_id and bool(def.get("boss",floor_index==4)) else rng.randi_range(2,4)
		var kind := "start" if i==0 else "boss" if i==boss_id else "treasure" if i==spine else "shrine" if i==spine+1 else "elite" if i==spine-2 else "combat"
		for y in range(c.y-radius,c.y+radius+1):
			for x in range(c.x-radius,c.x+radius+1):
				tiles[index(Vector2i(x,y))]=1
		rooms.append({"center":c,"radius":radius,"kind":kind})
		if kind=="boss":
			spawns.append({"tile":c,"enemy":def["guardian"],"rank":"boss" if bool(def.get("boss",floor_index==4)) else "guardian"})
		elif kind=="combat" or kind=="elite":
			var population := (3 if kind=="elite" else rng.randi_range(3,5))+(1 if mutator=="blood_moon" else 0)
			for k in range(population):
				var tile := c+Vector2i(k%3-1,k/3)
				var foes: Array = def["foes"]
				spawns.append({"tile":tile,"enemy":foes[rng.randi_range(0,foes.size()-1)],"rank":"elite" if kind=="elite" and k==0 else "normal"})
	for e in edges:
		carve_line(tiles,rooms[e.x]["center"],rooms[e.y]["center"])
		if mutator!="narrow":
			var a:Vector2i=rooms[e.x]["center"]
			var b:Vector2i=rooms[e.y]["center"]
			var offset:=Vector2i.DOWN if a.y==b.y else Vector2i.RIGHT
			carve_line(tiles,a+offset,b+offset)
	return {"tiles":tiles,"rooms":rooms,"edges":edges,"spawns":spawns,"start":rooms[0]["center"],"boss":rooms[boss_id]["center"],"floor":floor_index}

static func astar(tiles: PackedByteArray, start: Vector2i, goal: Vector2i) -> Array[Vector2i]:
	var result: Array[Vector2i] = []
	if not walkable(tiles,start) or not walkable(tiles,goal):
		return result
	var open: Array[Vector2i] = [start]
	var closed: Dictionary = {}
	var distance: Dictionary = {start:0}
	var parent: Dictionary = {}
	while not open.is_empty():
		var best: int = 0
		var best_score: int = 1000000
		for i in range(open.size()):
			var c := open[i]
			var score: int = int(distance[c])+absi(c.x-goal.x)+absi(c.y-goal.y)
			if score<best_score:
				best=i
				best_score=score
		var current: Vector2i = open.pop_at(best)
		if current==goal:
			while current!=start:
				result.push_front(current)
				current=parent[current]
			return result
		closed[current]=true
		for dir in DIRS:
			var p := current+dir
			if not walkable(tiles,p) or closed.has(p):
				continue
			var cost: int = int(distance[current])+1
			if cost<int(distance.get(p,1000000)):
				distance[p]=cost
				parent[p]=current
				if not open.has(p):open.append(p)
	return result
