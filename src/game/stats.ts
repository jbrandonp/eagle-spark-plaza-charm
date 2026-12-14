import { critChance } from "./combat"
import { AFFIX_MAP, BASE_MAP, CLASSES, clamp } from "./data"
import type { DamageType, Item } from "./types"
import type { World } from "./world"

export type Derived = {
  maxHp: number
  maxMana: number
  armor: number
  defense: number
  ar: number
  move: number
  crit: number
  ias: number
  mf: number
  thorns: number
  firePct: number
  res: Record<DamageType, number>
  flat: Record<DamageType, number>
  tags: string[]
  range: number
  aps: number
  dmin: number
  dmax: number
  uniques: string[]
  str: number
  dex: number
  int: number
  vit: number
  nrg: number
}

function blankFlat(): Record<DamageType, number> {
  return { physical: 0, fire: 0, cold: 0, lightning: 0, poison: 0, shadow: 0 }
}

export function derive(w: World): Derived {
  const c = CLASSES[w.classId]
  const p = w.player
  const attr = { ...p.attrs }
  const flat = blankFlat()
  const res = blankFlat()
  let armor = 0
  let hp = 0
  let mana = 0
  let ias = 0
  let move = 0
  let crit = 0
  let mf = 0
  let thorns = 0
  let firePct = 0
  const uniques: string[] = []
  let weapon: Item | null = null
  const pieces: { it: Item; slot: string }[] = []
  for (const slot of Object.keys(p.equip) as (keyof Equip)[]) {
    const it = p.equip[slot]
    if (!it) continue
    pieces.push({ it, slot })
    if (it.uniqueId) uniques.push(it.uniqueId)
    for (const a of it.affixes) {
      const def = AFFIX_MAP[a.id]
      if (!def) continue
      if (def.stat === "attr" && def.attr) attr[def.attr] += a.value
    }
  }
  for (const { it, slot } of pieces) {
    const base = BASE_MAP[it.baseId]
    if (!base) continue
    const ok =
      (base.req.str ?? 0) <= attr.str &&
      (base.req.dex ?? 0) <= attr.dex &&
      (base.req.int ?? 0) <= attr.int
    if (!ok) continue
    armor += base.armor
    mana += base.mana
    firePct += base.firePct
    move += base.move
    if (slot === "weapon") weapon = it
    for (const a of it.affixes) {
      const def = AFFIX_MAP[a.id]
      if (!def) continue
      if (def.stat === "flat" && def.damage) flat[def.damage] += a.value
      else if (def.stat === "armor") armor += a.value
      else if (def.stat === "hp") hp += a.value
      else if (def.stat === "mana") mana += a.value
      else if (def.stat === "resist" && def.damage) res[def.damage] += a.value / 100
      else if (def.stat === "ias") ias += a.value / 100
      else if (def.stat === "move") move += a.value / 100
      else if (def.stat === "crit") crit += a.value / 100
      else if (def.stat === "mf") mf += a.value
      else if (def.stat === "thorns") thorns += a.value
    }
  }
  const tags = weapon ? BASE_MAP[weapon.baseId]!.tags : ["unarmed"]
  const wb = weapon ? BASE_MAP[weapon.baseId]! : null
  return {
    maxHp: Math.round(c.baseHp + attr.vit * c.hpPerVit + hp),
    maxMana: Math.round(c.baseMana + attr.nrg * c.manaPerNrg + mana),
    armor,
    defense: armor * 0.35,
    ar: c.baseAr + attr.dex * 2,
    move: clamp(c.move * (1 + move), 2, 7.5),
    crit: critChance(attr.dex, crit),
    ias,
    mf,
    thorns,
    firePct,
    res,
    flat,
    tags,
    range: wb?.range ?? 1.4,
    aps: (wb?.aps ?? 1.3) * (1 + ias),
    dmin: wb?.dmg?.[0] ?? 2,
    dmax: wb?.dmg?.[1] ?? 4,
    uniques,
    ...attr,
  }
}

