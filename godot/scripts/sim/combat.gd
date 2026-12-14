extends RefCounted
## Pure formulas; no scene or random-number dependencies.

static func hit_chance(attack_rating: float, defense: float, balance: Dictionary) -> float:
	var p: Dictionary = balance["hit"]
	return clampf(float(p["base"]) + (attack_rating - defense) / (attack_rating + defense + float(p["denominator"])), float(p["min"]), float(p["max"]))

static func mitigate(raw: float, damage_type: String, armor: float, resist: float, balance: Dictionary, damage_over_time: bool = false) -> float:
	if raw <= 0.0:
		return 0.0
	var p: Dictionary = balance["mitigation"]
	var taken: float = raw * (1.0 - clampf(resist, float(p["resist_min"]), float(p["resist_cap"])))
	if damage_type == "physical" and not damage_over_time:
		var scale: float = float(p["armor_scale"])
		taken *= scale / (scale + maxf(0.0, armor))
	return maxf(float(p["minimum"]), taken)

static func crit_chance(dexterity: float, bonus: float, balance: Dictionary) -> float:
	var p: Dictionary = balance["crit"]
	return clampf(float(p["base"]) + dexterity * float(p["dex_scale"]) + bonus, 0.0, float(p["cap"]))

static func xp_to_next(level: int, balance: Dictionary) -> int:
	var p: Dictionary = balance["xp"]
	return floori(float(p["base"]) * pow(float(level), float(p["exponent"])))
