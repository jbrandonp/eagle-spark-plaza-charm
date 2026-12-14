import { AFFIXES, AFFIX_MAP, BASES, UNIQUES, clamp } from "./data"
import type { Rng } from "./rng"
import type { Item, Rarity } from "./types"

let seq = 1
function iid() {
  seq += 1
  return `it${seq.toString(36)}`
}

/** Reserve legacy item IDs before creating new loot after loading a save. */
export function reserveItemIds(items: readonly (Item | null)[]) {
  for (const item of items) {
    if (!item || !/^it[0-9a-z]+$/.test(item.iid)) continue
    const value = Number.parseInt(item.iid.slice(2), 36)
    if (Number.isSafeInteger(value) && value < Number.MAX_SAFE_INTEGER - 1) seq = Math.max(seq, value)
  }
}

const WEIGHTS: Record<string, number[]> = {
  normal: [70, 26, 4, 0, 0],
  elite: [20, 55, 22, 3, 0],
  guardian: [0, 45, 46, 9, 0],
  boss: [0, 20, 50, 25, 5],
}
const ORDER: Rarity[] = ["normal", "magic", "rare", "epic", "legendary"]

export function rollRarity(rng: Rng, rank: string, mf: number): Rarity {
  const base = WEIGHTS[rank] ?? WEIGHTS.normal!
  const mult = 1 + clamp(mf, 0, 150) / 150
  const w = base.map((v, i) => v * Math.pow(mult, i / 2))
  const sum = w.reduce((a, b) => a + b, 0)
  let r = rng.next() * sum
  for (let i = 0; i < w.length; i++) {
    r -= w[i]!
    if (r < 0 && w[i]! > 0) return ORDER[i]!
  }
  return "normal"
}

function tierFor(ilvl: number) {
  return ilvl < 6 ? 0 : ilvl < 12 ? 1 : 2
}

function rollAffix(rng: Rng, ilvl: number, families: Set<string>, kind?: "prefix" | "suffix", tierBonus = 0) {
  const pool = AFFIXES.filter((a) => !families.has(a.family) && (!kind || a.kind === kind))
  if (!pool.length) return null
  const aff = rng.pick(pool)
  const t = aff.tiers[Math.min(tierFor(ilvl) + tierBonus, aff.tiers.length - 1)]!
  families.add(aff.family)
  return { id: aff.id, value: rng.int(t[0], t[1]) }
}

export function rollItem(rng: Rng, ilvl: number, rarity: Rarity, uniqueId: string | null = null, preferredBaseIds?: readonly string[]): Item {
  if (uniqueId) {
    const u = UNIQUES.find((x) => x.id === uniqueId)!
    return { iid: iid(), baseId: u.baseId, rarity: "legendary", ilvl, affixes: [], uniqueId }
  }
  const preferred = preferredBaseIds ? BASES.filter(b => preferredBaseIds.includes(b.id)) : []
  const base = rng.pick(preferred.length && rng.chance(0.35) ? preferred : BASES)
  const affixes: { id: string; value: number }[] = []
  const families = new Set<string>()
  const add = (kind?: "prefix" | "suffix") => {
    const a = rollAffix(rng, ilvl, families, kind, rarity === "epic" ? 1 : 0)
    if (a) affixes.push(a)
  }
  if (rarity === "magic") {
    if (rng.chance(0.2)) {
      add("prefix")
      add("suffix")
    } else add(rng.chance(0.5) ? "prefix" : "suffix")
  } else if (rarity === "rare") {
    const n = rng.chance(0.5) ? 4 : 3
    for (let i = 0; i < n; i++) add()
  } else if (rarity === "epic") {
    for (let i = 0; i < 4; i++) add()
  } else if (rarity === "legendary") {
    const u = rng.pick(UNIQUES)
    return { iid: iid(), baseId: u.baseId, rarity, ilvl, affixes: [], uniqueId: u.id }
  }
  return { iid: iid(), baseId: base.id, rarity, ilvl, affixes, uniqueId: null }
}

export function describeAffix(id: string, value: number): string {
  const a = AFFIX_MAP[id]
  if (!a) return id
  if (a.stat === "resist" || a.stat === "ias" || a.stat === "move" || a.stat === "crit" || a.stat === "mf")
    return `+${value} % ${a.name}`
  if (a.stat === "flat") return `+${value} ${a.name}`
  if (a.stat === "armor") return `+${value} armure`
  if (a.stat === "hp") return `+${value} vie`
  if (a.stat === "mana") return `+${value} mana`
  if (a.stat === "thorns") return `${value} épines`
  if (a.stat === "attr") return `+${value} ${a.attr}`
  return a.name
}

export function sellValue(rarity: Rarity, ilvl: number): number {
  const m = { normal: 2, magic: 6, rare: 16, epic: 40, legendary: 0 }[rarity]
  return ilvl * m
}

export function makeStarter(baseId: string): Item {
  return { iid: iid(), baseId, rarity: "normal", ilvl: 1, affixes: [], uniqueId: null }
}
