extends RefCounted
const Combat = preload("res://scripts/sim/combat.gd")
const Design = preload("res://scripts/sim/design.gd")
var rules: Dictionary
var balance: Dictionary
var design: Dictionary
var class_id: String
var rng := RandomNumberGenerator.new()
var hp: float
var max_hp: float
var mana: float
var max_mana: float
var stamina: float = 100.0
var player_pos := Vector2.ZERO
var enemy_pos := Vector2(4, 0)
var enemy_hp: float
var warning_pos := Vector2.ZERO
var windup: float = 0.0
var recovery: float = 0.0
var attack_timer: float = 0.0
var dodge_timer: float = 0.0
var immunity: float = 0.0
var regen_pause: float = 0.0
var dodge_dir := Vector2.ZERO
var outcome: String = "play"
var move_speed: float
var attack_rating: float

func _init(config: Dictionary, combat: Dictionary, traits: Dictionary, classes: Dictionary, selected: String, seed_value: int) -> void:
	rules = config
	balance = combat
	design = traits
	class_id = selected
	rng.seed = seed_value
	var c: Dictionary = classes[selected]
	max_hp = float(c["base_hp"]) + float(c["attrs"]["vit"]) * float(c["hp_per_vit"])
	max_mana = float(c["base_mana"]) + float(c["attrs"]["nrg"]) * float(c["mana_per_nrg"])
	hp = max_hp
	mana = max_mana
	move_speed = float(c["move"])
	attack_rating = float(c["base_ar"]) + float(c["attrs"]["dex"]) * 2.0
	enemy_hp = float(rules["enemy"]["hp"])

func tick(dt: float, wish: Vector2, attack: bool, dodge: bool) -> void:
	if outcome != "play":
		return
	var p: Dictionary = rules["player"]
	var e: Dictionary = rules["enemy"]
	attack_timer = maxf(0, attack_timer - dt)
	dodge_timer = maxf(0, dodge_timer - dt)
	immunity = maxf(0, immunity - dt)
	regen_pause = maxf(0, regen_pause - dt)
	if regen_pause <= 0:
		stamina = minf(100, stamina + float(p["stamina_regen"]) * dt)
	if dodge and dodge_timer <= 0 and stamina >= float(p["dodge_cost"]):
		dodge_timer = float(p["dodge_recovery"])
		immunity = float(p["immunity"])
		dodge_dir = wish.normalized() if wish.length() > 0.01 else (player_pos - enemy_pos).normalized()
		stamina -= float(p["dodge_cost"])
		regen_pause = float(p["stamina_pause"])
	var moving := dodge_timer > float(p["dodge_recovery"]) - float(p["dodge_duration"])
	var velocity := dodge_dir * move_speed * float(p["dodge_speed"]) if moving else wish.limit_length() * move_speed
	player_pos += velocity * dt
	player_pos = player_pos.clamp(Vector2(-6,-6),Vector2(6,6))
	if attack and attack_timer <= 0 and not moving:
		attack_timer = float(p["attack_period"])
		if player_pos.distance_to(enemy_pos) <= float(p["attack_range"]) and rng.randf() <= Combat.hit_chance(attack_rating, float(e["defense"]), balance):
			enemy_hp = maxf(0, enemy_hp - Combat.mitigate(float(p["attack_damage"]), "physical", float(e["armor"]), 0, balance))
			var reward := Design.basic_reward(class_id, true, false, design)
			stamina = minf(100, stamina + float(reward["stamina"]))
			mana = minf(max_mana, mana + float(reward["mana"]))
			if enemy_hp <= 0:
				outcome = "win"
				windup = 0
				return
	if windup > 0:
		windup -= dt
		if windup <= 0:
			windup = 0
			if player_pos.distance_to(warning_pos) <= float(e["radius"]) and immunity <= 0:
				hp = maxf(0, hp - Combat.mitigate(float(e["damage"]), "physical", 0, 0, balance))
				if hp <= 0:
					outcome = "dead"
			recovery = float(e["recovery"])
	elif recovery > 0:
		recovery = maxf(0, recovery - dt)
	elif player_pos.distance_to(enemy_pos) <= float(e["range"]):
		warning_pos = enemy_pos
		windup = float(e["windup"])
	else:
		enemy_pos = enemy_pos.move_toward(player_pos, float(e["speed"]) * dt)
