extends RefCounted

static func wish(camera_basis: Basis, axis: Vector2) -> Vector3:
	var forward := Vector3(-camera_basis.z.x, 0.0, -camera_basis.z.z).normalized()
	var right := Vector3(camera_basis.x.x, 0.0, camera_basis.x.z).normalized()
	var direction := right * axis.x + forward * axis.y
	return direction.limit_length(1.0)
