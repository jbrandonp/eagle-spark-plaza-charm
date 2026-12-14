export type DamageType = "physical" | "fire" | "cold" | "lightning" | "poison" | "shadow"
export type Rarity = "normal" | "magic" | "rare" | "epic" | "legendary"
export type ClassId = "ashen" | "lector" | "nightwire" | "vigile"
export type Slot =
  | "weapon"
  | "offhand"
  | "helm"
  | "chest"
  | "gloves"
  | "boots"
  | "amulet"
  | "ring"
export type Delivery = "arc" | "projectile" | "zone" | "nova" | "self" | "dash"

export type StatusDef = {
  id: string
  dps: number
  slow: number
  taken: number
  armor: number
  dmg: number
  as: number
  move: number
  stun: number
  fear: number
}

export type Affix = {
  id: string
  name: string
  family: string
  kind: "prefix" | "suffix"
  tiers: [number, number][]
  stat:
    | "flat"
    | "armor"
    | "hp"
    | "mana"
    | "attr"
    | "resist"
    | "ias"
    | "move"
    | "crit"
    | "mf"
    | "thorns"
  damage?: DamageType
  attr?: "str" | "dex" | "int" | "vit" | "nrg"
}

export type ItemBase = {
  id: string
  name: string
  slot: Slot
  tags: string[]
  range: number
  aps: number
  dmg: [number, number] | null
  dmgType: DamageType
  armor: number
  mana: number
  firePct: number
  move: number
  req: Partial<Record<"str" | "dex" | "int", number>>
}

export type SkillDef = {
  id: string
  classId: ClassId
  tree: string
  name: string
  desc: string
  delivery: Delivery
  tags: string[]
  weaponScale: number
  flat: { type: DamageType; min: number; max: number } | null
  stamina: number
  mana: number
  cooldown: number
  range: number
  arc: number
  radius: number
  speed: number
  lifetime: number
  tick: number
  delay: number
  pierce: number
  count: number
  spread: number
  execute: boolean
  backstab: boolean
  isolated: boolean
  pull: number
  stealth: number
  consumePotion: boolean
  passive: "" | "second_wind" | "riposte"
  status: StatusDef | null
  buff: StatusDef | null
}

export type EnemyDef = {
  id: string
  name: string
  hp: number
  defense: number
  armor: number
  dmg: [number, number]
  dmgType: DamageType
  move: number
  aggro: number
  range: number
  home: number
  xpRank: number
  attack: "circle" | "line" | "projectile" | "boss"
  telegraph: number
  recover: number
  radius: number
  color: string
}

export type Item = {
  iid: string
  baseId: string
  rarity: Rarity
  ilvl: number
  affixes: { id: string; value: number }[]
  uniqueId: string | null
  sigil?: "ward" | "choir" | "thread"
}

export type StatusInst = {
  id: string
  left: number
  tick: number
  tickAcc: number
  dps: number
  type: DamageType
  slow: number
  taken: number
  armor: number
  dmg: number
  as: number
  move: number
  stun: number
  fear: number
}
