extends SceneTree
const Combat = preload("res://scripts/sim/combat.gd")
const Movement = preload("res://scripts/sim/movement.gd")
var failures: int = 0

func check(condition: bool, label: String) -> void:
	if not condition:
		failures += 1
		push_error(label)

func _initialize() -> void:
	var balance: Variant = JSON.parse_string(FileAccess.get_file_as_string("res://data/balance.json"))
	if not balance is Dictionary:
		push_error("Missing or invalid balance.json")
		quit(1)
		return
	check(absf(Combat.hit_chance(70, 10, balance) - (0.5 + 60.0 / 180.0)) < 0.0001, "hit chance")
	check(absf(Combat.mitigate(100, "physical", 20, 0, balance) - 100.0 * 100.0 / 120.0) < 0.0001, "physical")
	check(Combat.mitigate(100, "fire", 500, 0.5, balance) == 50, "fire ignores armor")
	check(Combat.mitigate(100, "fire", 0, -0.2, balance) == 120, "negative resistance")
	check(Combat.mitigate(0, "physical", 0, 0, balance) == 0, "zero damage")
	check(Combat.mitigate(0.2, "physical", 0, 0, balance) == 1, "minimum damage")
	check(Combat.mitigate(100, "physical", 500, 0, balance, true) == 100, "DoT ignores armor")
	var xp := {1:40, 2:129, 5:617, 10:2004, 20:6513, 30:12976, 40:21162}
	for level in xp:
		check(Combat.xp_to_next(level, balance) == xp[level], "xp level %s" % level)
	var camera_basis := Basis.from_euler(Vector3(deg_to_rad(-52), deg_to_rad(45), 0))
	var right: Vector3 = Movement.wish(camera_basis, Vector2(1, 0))
	var forward: Vector3 = Movement.wish(camera_basis, Vector2(0, 1))
	check(right.dot(camera_basis.x) > 0.99, "D goes right")
	check(forward.dot(camera_basis.y) > 0.5, "W goes up on screen")
	check(Movement.wish(camera_basis, Vector2(1, 1)).length() <= 1.0001, "diagonal speed cap")
	print("Godot foundation checks; failures: ", failures)
	quit(1 if failures else 0)
