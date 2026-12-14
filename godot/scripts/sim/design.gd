extends RefCounted
## Pure V3 balance helpers; data must be provided by the caller.

static func basic_reward(class_id: String, hit: bool, rear: bool, design: Dictionary) -> Dictionary:
	var trait_data: Dictionary = design["class_traits"][class_id]
	if not hit:
		return {"stamina": 0.0, "mana": 0.0}
	return {
		"stamina": float(trait_data["basic_stamina"]) + (float(trait_data["rear_stamina"]) if rear else 0.0),
		"mana": float(trait_data["basic_mana"])
	}

static func rarity_weights(rank: String, magic_find: float, design: Dictionary) -> Array[float]:
	var rarity: Dictionary = design["rarity"]
	var tables: Dictionary = rarity["weights"]
	var base: Array = tables.get(rank, tables["normal"])
	var cap: float = float(rarity["magic_find_cap"])
	var factor: float = 1.0 + clampf(magic_find, 0.0, cap) / cap
	var output: Array[float] = []
	var sum: float = 0.0
	for i in range(base.size()):
		var weight: float = float(base[i]) * pow(factor, float(i) * float(rarity["tier_exponent"]))
		output.append(weight)
		sum += weight
	for i in range(output.size()):
		output[i] /= sum
	return output

static func vow_damage(raw: float, active: bool, design: Dictionary) -> float:
	return raw * (float(design["iron_vow"]["incoming_damage_multiplier"]) if active else 1.0)
