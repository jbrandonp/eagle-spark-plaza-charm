import {specialization,validSigil} from "./rpg"
import { critChance } from "./combat"
import { AFFIX_MAP, BASE_MAP, CLASSES, clamp } from "./data"
import type { DamageType, Item } from "./types"
import type { Equip, World } from "./world"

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
  activeSlots: string[]
  sets:Record<string,number>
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
  const remaining = (Object.keys(p.equip) as (keyof Equip)[]).flatMap(slot => {
    const it = p.equip[slot]
    return it && BASE_MAP[it.baseId] ? [{ it, slot }] : []
  })
  // No self-qualifying items or unsupported cycles.
  let progress = true
  while (progress) {
    progress = false
    for (let i = 0; i < remaining.length; i++) {
      const piece = remaining[i]!
      const base = BASE_MAP[piece.it.baseId]!
      if ((base.req.str ?? 0) > attr.str || (base.req.dex ?? 0) > attr.dex || (base.req.int ?? 0) > attr.int) continue
      remaining.splice(i--, 1)
      pieces.push(piece)
      progress = true
      for (const a of piece.it.affixes) {
        const def = AFFIX_MAP[a.id]
        if (def?.stat === "attr" && def.attr) attr[def.attr] += a.value
      }
    }
  }
  for (const { it, slot } of pieces) {
    const base = BASE_MAP[it.baseId]!
    if (it.uniqueId) uniques.push(it.uniqueId)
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
  const sets:Record<string,number>={}
  for(const {it} of pieces)if(validSigil(it,it.sigil))sets[it.sigil]=(sets[it.sigil]??0)+1
  if((sets.ward??0)>=2)armor+=12;if((sets.ward??0)>=3)hp+=18
  if((sets.choir??0)>=2)mana+=14;if((sets.choir??0)>=3){res.fire+=.08;res.cold+=.08}
  if((sets.thread??0)>=2)ias+=.05;if((sets.thread??0)>=3)move+=.05
  const spec=specialization(w);if(spec){armor+=spec.armor;ias+=spec.ias}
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
    activeSlots: pieces.map(p => p.slot),
    sets,
    ...attr,
  }
}

