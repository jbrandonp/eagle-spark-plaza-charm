import { clamp } from "./data"
import type { DamageType } from "./types"

export function hitChance(attackRating: number, defense: number): number {
  const denom = attackRating + defense + 100
  return clamp(0.5 + (attackRating - defense) / denom, 0.05, 0.95)
}

/** Armor mitigates physical only. Minimum 1 if raw > 0. */
export function mitigate(
  raw: number,
  type: DamageType,
  armor: number,
  resist: number,
  cap = 0.75,
): number {
  if (raw <= 0) return 0
  const r = clamp(resist, -0.3, cap)
  let taken = raw * (1 - r)
  if (type === "physical") taken *= 100 / (100 + Math.max(0, armor))
  return Math.max(1, taken)
}

export function critChance(dex: number, bonus: number): number {
  return clamp(0.02 + dex * 0.002 + bonus, 0, 0.5)
}

export function inArc(
  ax: number,
  az: number,
  facing: number,
  tx: number,
  tz: number,
  range: number,
  arcDeg: number,
): boolean {
  const dx = tx - ax
  const dz = tz - az
  const d = Math.hypot(dx, dz)
  if (d > range) return false
  if (d < 0.001) return true
  const fx = -Math.sin(facing)
  const fz = -Math.cos(facing)
  const dot = (dx * fx + dz * fz) / d
  return dot >= Math.cos((arcDeg / 2) * (Math.PI / 180))
}

export function inCircle(ax: number, az: number, tx: number, tz: number, radius: number): boolean {
  return (tx - ax) ** 2 + (tz - az) ** 2 <= radius * radius
}

/** Distance from point to segment, limited to the segment length. */
export function inLine(
  ox: number,
  oz: number,
  dx: number,
  dz: number,
  length: number,
  width: number,
  tx: number,
  tz: number,
): boolean {
  const px = tx - ox
  const pz = tz - oz
  const along = px * dx + pz * dz
  if (along < 0 || along > length) return false
  const cx = dx * along
  const cz = dz * along
  return (px - cx) ** 2 + (pz - cz) ** 2 <= (width / 2) ** 2
}

export function behindTarget(
  enemyX: number,
  enemyZ: number,
  enemyFacing: number,
  playerX: number,
  playerZ: number,
): boolean {
  const fx = -Math.sin(enemyFacing)
  const fz = -Math.cos(enemyFacing)
  const dx = playerX - enemyX
  const dz = playerZ - enemyZ
  const d = Math.hypot(dx, dz) || 1
  return (fx * dx + fz * dz) / d < -0.25
}
