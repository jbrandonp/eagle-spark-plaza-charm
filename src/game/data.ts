import {NATIVE_CLASS,NATIVE_SKILLS,NATIVE_FLOORS,NATIVE_ENEMIES} from "./muse-content"
import type {
  Affix,
  ClassId,
  DamageType,
  EnemyDef,
  ItemBase,
  SkillDef,
  StatusDef,
} from "./types"

const no = (id: string, extra: Partial<StatusDef> = {}): StatusDef => ({
  id,
  dps: 0,
  slow: 0,
  taken: 0,
  armor: 0,
  dmg: 0,
  as: 0,
  move: 0,
  stun: 0,
  fear: 0,
  ...extra,
})

export const TILE = 2
export const MAP = 48

export const CLASSES: Record<
  ClassId,
  {
    id: ClassId
    name: string
    blurb: string
    color: string
    baseHp: number
    hpPerVit: number
    baseMana: number
    manaPerNrg: number
    baseAr: number
    move: number
    attrs: { str: number; dex: number; int: number; vit: number; nrg: number }
    weapon: string
    primary: string
    secondary: string
  }
> = {
  ashen: {
    id: "ashen",
    name: "Cendrier",
    blurb: "Haches, cris, et le refus de reculer.",
    color: "#8c3a2f",
    baseHp: 70,
    hpPerVit: 4,
    baseMana: 24,
    manaPerNrg: 1.5,
    baseAr: 40,
    move: 4.4,
    attrs: { str: 14, dex: 10, int: 8, vit: 14, nrg: 8 },
    weapon: "axe_crude",
    primary: "ashen_cleave",
    secondary: "ashen_shout",
  },
  lector: {
    id: "lector",
    name: "Liseuse",
    blurb: "Elle lit les noms. Les noms brûlent.",
    color: "#3a6f8c",
    baseHp: 46,
    hpPerVit: 2.5,
    baseMana: 55,
    manaPerNrg: 3.5,
    baseAr: 25,
    move: 4.6,
    attrs: { str: 8, dex: 10, int: 16, vit: 9, nrg: 14 },
    weapon: "staff_ash",
    primary: "lector_ember",
    secondary: "lector_bolt",
  },
  nightwire: {
    id: "nightwire",
    name: "Fil-de-nuit",
    blurb: "Couloirs, dos tournés, fil qui coupe.",
    color: "#3f6b45",
    baseHp: 56,
    hpPerVit: 3,
    baseMana: 36,
    manaPerNrg: 2.2,
    baseAr: 35,
    move: 5.1,
    attrs: { str: 10, dex: 16, int: 10, vit: 11, nrg: 10 },
    weapon: "dagger_wire",
    primary: "night_knife",
    secondary: "night_cut",
  },
  vigile: NATIVE_CLASS,
}

export const FLOORS: {id:string;index:number;name:string;rooms:readonly [number,number];trap:number;foes:readonly string[];boss:boolean;mutator:string|null;guardian?:string}[] = [
  {
    id: "narthex",
    index: 1,
    name: "Narthex",
    rooms: [6, 7],
    trap: 0,
    foes: ["bone_thrall"],
    boss: false,
    mutator: null as string | null,
  },
  {
    id: "crypts",
    index: 2,
    name: "Cryptes",
    rooms: [7, 8],
    trap: 0.02,
    foes: ["bone_thrall", "crypt_bat"],
    boss: false,
    mutator: null,
  },
  {
    id: "ashworks",
    index: 3,
    name: "Cendriers",
    rooms: [8, 9],
    trap: 0.04,
    foes: ["bone_thrall", "ash_cultist", "grave_brute"],
    boss: false,
    mutator: null,
  },
  {
    id: "belfry",
    index: 4,
    name: "Clocher",
    rooms: [7, 8],
    trap: 0.03,
    foes: ["ash_cultist", "grave_brute"],
    boss: true,
    mutator: "mourning",
  },
  ...NATIVE_FLOORS.map(f=>({...f,rooms:[f.rooms[0]!,f.rooms[1]!] as const})),
]

export const MUTATORS: { id: string; name: string; line: string }[] = [
  { id: "blood_moon", name: "Lune de sang", line: "Plus de monde. Plus de trouvailles." },
  { id: "silence", name: "Silence", line: "Le mana ne revient pas. Les fioles, si." },
  { id: "narrow", name: "Étroit", line: "Les couloirs ne font qu’un. Pas de boucle facile." },
  { id: "mourning", name: "Deuil", line: "La lumière baisse. Les cercles au sol, non." },
  { id: "tithe", name: "Dîme", line: "Ils encaissent plus. Ils paient plus." },
]

export const SHRINES: { id: string; name: string; cost: string; gain: string }[] = [
  { id: "blood", name: "Sang", cost: "Perds 20 % de ta vie.", gain: "+25 % de dégâts, 60 s." },
  { id: "ash", name: "Cendre", cost: "Détruit un objet magique du sac.", gain: "Un objet normal équipé devient magique." },
  { id: "thirst", name: "Soif", cost: "30 mana.", gain: "La vie se remplit." },
  { id: "name", name: "Nom", cost: "−10 % de vitesse, 45 s.", gain: "La carte de l’étage se révèle." },
]

export const ENEMIES: Record<string, EnemyDef> = {
  ...NATIVE_ENEMIES,
  bone_thrall: {
    id: "bone_thrall",
    name: "Serf d’os",
    hp: 28,
    defense: 8,
    armor: 4,
    dmg: [4, 6],
    dmgType: "physical",
    move: 3.2,
    aggro: 7,
    range: 1.45,
    home: 1,
    xpRank: 1,
    attack: "circle",
    telegraph: 0.35,
    recover: 0.4,
    radius: 0.42,
    color: "#cbbba4",
  },
  crypt_bat: {
    id: "crypt_bat",
    name: "Chauve-crypte",
    hp: 14,
    defense: 4,
    armor: 0,
    dmg: [3, 4],
    dmgType: "physical",
    move: 5.4,
    aggro: 8,
    range: 1.2,
    home: 2,
    xpRank: 1,
    attack: "circle",
    telegraph: 0.28,
    recover: 0.25,
    radius: 0.34,
    color: "#6d5a78",
  },
  ash_cultist: {
    id: "ash_cultist",
    name: "Cultiste de cendre",
    hp: 22,
    defense: 6,
    armor: 2,
    dmg: [5, 8],
    dmgType: "fire",
    move: 2.8,
    aggro: 9,
    range: 7,
    home: 3,
    xpRank: 1,
    attack: "projectile",
    telegraph: 0.45,
    recover: 0.45,
    radius: 0.4,
    color: "#d07a3a",
  },
  grave_brute: {
    id: "grave_brute",
    name: "Brute de tombe",
    hp: 70,
    defense: 14,
    armor: 16,
    dmg: [10, 14],
    dmgType: "physical",
    move: 2.4,
    aggro: 6,
    range: 1.7,
    home: 3,
    xpRank: 1,
    attack: "line",
    telegraph: 0.7,
    recover: 0.55,
    radius: 0.58,
    color: "#8d7a68",
  },
  mournful_sacristan: {
    id: "mournful_sacristan",
    name: "Sacristain endeuillé",
    hp: 420,
    defense: 18,
    armor: 20,
    dmg: [8, 11],
    dmgType: "physical",
    move: 3,
    aggro: 30,
    range: 1.8,
    home: 4,
    xpRank: 25,
    attack: "boss",
    telegraph: 0.45,
    recover: 0.35,
    radius: 0.72,
    color: "#e6d7a8",
  },
}

export const ELITE_AFFIXES = [
  { id: "swift", name: "Prompt", color: "#d4a017" },
  { id: "brutal", name: "Brutal", color: "#c44b3c" },
  { id: "molten", name: "Fondu", color: "#e07a3d" },
  { id: "warded", name: "Gardé", color: "#8fb7d6" },
] as const

export const BARKS = [
  "Tu redescends. Ils redescendent tous.",
  "La cloche n’appelle pas les morts. Elle les compte.",
  "Si tu meurs, je ne range pas ton nom. Je le raye.",
  "L’or du caveau sent le vieux sang. Ne le lèche pas.",
  "Quatre étages. Après, ce n’est plus un cimetière.",
  "Pose ton sac. Les morts n’ont pas de poches, toi si.",
]

export const LORE = [
  { id: "stone", title: "Pierre usée", text: "Ici on enterrait le nom avant le corps." },
  { id: "bell", title: "Cloche fêlée", text: "Une fêlure en forme de bouche. Elle ne sonne plus pour les vivants." },
  { id: "page", title: "Page", text: "Un prénom à moitié léché par le feu. Le reste attend." },
]

export const BASES: ItemBase[] = [
  { id: "axe_crude", name: "Hache grossière", slot: "weapon", tags: ["axe"], range: 1.8, aps: 1.05, dmg: [7, 12], dmgType: "physical", armor: 0, mana: 0, firePct: 0, move: 0, req: { str: 12 } },
  { id: "axe_grave", name: "Hache de tombe", slot: "weapon", tags: ["axe"], range: 1.9, aps: 0.95, dmg: [11, 18], dmgType: "physical", armor: 0, mana: 0, firePct: 0, move: 0, req: { str: 18 } },
  { id: "mace_bell", name: "Masse-cloche", slot: "weapon", tags: ["mace"], range: 1.7, aps: 1, dmg: [8, 13], dmgType: "physical", armor: 0, mana: 0, firePct: 0, move: 0, req: { str: 14 } },
  { id: "sword_short", name: "Épée courte", slot: "weapon", tags: ["sword"], range: 1.7, aps: 1.25, dmg: [5, 9], dmgType: "physical", armor: 0, mana: 0, firePct: 0, move: 0, req: { dex: 12 } },
  { id: "dagger_wire", name: "Dague de fil", slot: "weapon", tags: ["dagger"], range: 1.5, aps: 1.55, dmg: [3, 6], dmgType: "physical", armor: 0, mana: 0, firePct: 0, move: 0, req: { dex: 12 } },
  { id: "staff_ash", name: "Bâton de cendre", slot: "weapon", tags: ["staff"], range: 2, aps: 1, dmg: [4, 7], dmgType: "physical", armor: 0, mana: 0, firePct: 0, move: 0, req: { int: 12 } },
  { id: "focus_page", name: "Page-focal", slot: "offhand", tags: ["focus"], range: 0, aps: 0, dmg: null, dmgType: "fire", armor: 0, mana: 8, firePct: 0.1, move: 0, req: { int: 10 } },
  { id: "shield_chapel", name: "Écu de chapelle", slot: "offhand", tags: ["shield"], range: 0, aps: 0, dmg: null, dmgType: "physical", armor: 18, mana: 0, firePct: 0, move: 0, req: { str: 12 } },
  { id: "helm_iron", name: "Chapel de fer", slot: "helm", tags: [], range: 0, aps: 0, dmg: null, dmgType: "physical", armor: 8, mana: 0, firePct: 0, move: 0, req: {} },
  { id: "helm_cloth", name: "Capuche", slot: "helm", tags: [], range: 0, aps: 0, dmg: null, dmgType: "physical", armor: 2, mana: 6, firePct: 0, move: 0, req: {} },
  { id: "chest_iron", name: "Haubert", slot: "chest", tags: [], range: 0, aps: 0, dmg: null, dmgType: "physical", armor: 22, mana: 0, firePct: 0, move: 0, req: { str: 14 } },
  { id: "chest_leather", name: "Cuir de crypte", slot: "chest", tags: [], range: 0, aps: 0, dmg: null, dmgType: "physical", armor: 10, mana: 0, firePct: 0, move: 0, req: { dex: 10 } },
  { id: "chest_robe", name: "Robe de lecteur", slot: "chest", tags: [], range: 0, aps: 0, dmg: null, dmgType: "physical", armor: 3, mana: 12, firePct: 0, move: 0, req: { int: 10 } },
  { id: "gloves_hide", name: "Gants de peau", slot: "gloves", tags: [], range: 0, aps: 0, dmg: null, dmgType: "physical", armor: 4, mana: 0, firePct: 0, move: 0, req: {} },
  { id: "boots_hide", name: "Bottes de peau", slot: "boots", tags: [], range: 0, aps: 0, dmg: null, dmgType: "physical", armor: 4, mana: 0, firePct: 0, move: 0.02, req: {} },
  { id: "amulet_pewter", name: "Étain", slot: "amulet", tags: [], range: 0, aps: 0, dmg: null, dmgType: "physical", armor: 0, mana: 0, firePct: 0, move: 0, req: {} },
  { id: "ring_iron", name: "Anneau de fer", slot: "ring", tags: [], range: 0, aps: 0, dmg: null, dmgType: "physical", armor: 0, mana: 0, firePct: 0, move: 0, req: {} },
]

const T = (a: number, b: number, c: number, d: number): [number, number][] => [
  [a, b],
  [c, d],
]

export const AFFIXES: Affix[] = [
  { id: "flat_phys", name: "tranchant", family: "flat_phys", kind: "prefix", tiers: T(2, 4, 5, 8), stat: "flat", damage: "physical" },
  { id: "flat_fire", name: "brûlant", family: "flat_fire", kind: "prefix", tiers: T(2, 4, 4, 7), stat: "flat", damage: "fire" },
  { id: "flat_armor", name: "blindé", family: "armor", kind: "prefix", tiers: T(4, 8, 9, 14), stat: "armor" },
  { id: "hp", name: "vivace", family: "hp", kind: "prefix", tiers: T(6, 10, 11, 18), stat: "hp" },
  { id: "mana", name: "clair", family: "mana", kind: "prefix", tiers: T(4, 8, 9, 14), stat: "mana" },
  { id: "str", name: "lourd", family: "str", kind: "prefix", tiers: T(1, 2, 3, 4), stat: "attr", attr: "str" },
  { id: "dex", name: "vif", family: "dex", kind: "prefix", tiers: T(1, 2, 3, 4), stat: "attr", attr: "dex" },
  { id: "int", name: "lu", family: "int", kind: "prefix", tiers: T(1, 2, 3, 4), stat: "attr", attr: "int" },
  { id: "vit", name: "solide", family: "vit", kind: "prefix", tiers: T(1, 2, 3, 4), stat: "attr", attr: "vit" },
  { id: "resist_fire", name: "de cendre", family: "rfire", kind: "suffix", tiers: T(8, 12, 13, 18), stat: "resist", damage: "fire" },
  { id: "resist_cold", name: "de givre", family: "rcold", kind: "suffix", tiers: T(8, 12, 13, 18), stat: "resist", damage: "cold" },
  { id: "resist_poison", name: "de fiel", family: "rpoison", kind: "suffix", tiers: T(8, 12, 13, 18), stat: "resist", damage: "poison" },
  { id: "ias", name: "prompt", family: "ias", kind: "suffix", tiers: T(4, 6, 7, 10), stat: "ias" },
  { id: "move", name: "léger", family: "move", kind: "suffix", tiers: T(3, 5, 6, 8), stat: "move" },
  { id: "crit", name: "cruel", family: "crit", kind: "suffix", tiers: T(1, 2, 3, 4), stat: "crit" },
  { id: "mf", name: "cupide", family: "mf", kind: "suffix", tiers: T(5, 8, 9, 12), stat: "mf" },
  { id: "thorns", name: "hérissé", family: "thorns", kind: "suffix", tiers: T(1, 3, 4, 6), stat: "thorns" },
]

export const UNIQUES: {
  id: string
  baseId: string
  name: string
  flavor: string
}[] = [
  { id: "ashen_bell", baseId: "mace_bell", name: "Cloche de cendre", flavor: "Elle sonne pour les vivants." },
  { id: "unwritten_page", baseId: "focus_page", name: "Page non écrite", flavor: "Le second mot n’était pas prévu." },
  { id: "hem_thread", baseId: "dagger_wire", name: "Fil d’ourlet", flavor: "Le dos est une couture." },
]

export function skill(
  partial: Pick<SkillDef, "id" | "classId" | "tree" | "name" | "desc" | "delivery"> &
    Partial<SkillDef>,
): SkillDef {
  return {
    tags: [],
    weaponScale: 0,
    flat: null,
    stamina: 0,
    mana: 0,
    cooldown: 1,
    range: 2,
    arc: 70,
    radius: 2,
    speed: 12,
    lifetime: 1,
    tick: 0.5,
    delay: 0.35,
    pierce: 0,
    count: 1,
    spread: 0,
    execute: false,
    backstab: false,
    isolated: false,
    pull: 0,
    stealth: 0,
    consumePotion: false,
    passive: "",
    status: null,
    buff: null,
    ...partial,
  }
}

const bleed = no("bleed", { dps: 2 })
const burn = no("burn", { dps: 3 })
const poison = no("poison", { dps: 3 })

export const SKILLS: SkillDef[] = [
  skill({ id: "ashen_cleave", classId: "ashen", tree: "Entaille", name: "Fendeur", desc: "Arc large. Cher en souffle.", delivery: "arc", tags: ["axe", "sword", "mace", "unarmed"], weaponScale: 1.35, stamina: 16, cooldown: 0.9, range: 2.2, arc: 110 }),
  skill({ id: "ashen_break", classId: "ashen", tree: "Entaille", name: "Brise-garde", desc: "Le prochain coup physique réussi inflige 15 % de dégâts de plus.", delivery: "self", mana: 8, cooldown: 6, buff: no("shred", {}) }),
  skill({ id: "ashen_execute", classId: "ashen", tree: "Entaille", name: "Exécution", desc: "Frappe lourde. ×1,8 sous 30 % de vie.", delivery: "arc", tags: ["axe", "sword", "mace", "unarmed"], weaponScale: 1.5, stamina: 18, cooldown: 2.2, range: 2, arc: 60, execute: true }),
  skill({ id: "ashen_ashwake", classId: "ashen", tree: "Entaille", name: "Sillage", desc: "Le sol derrière toi reste chaud.", delivery: "zone", flat: { type: "fire", min: 6, max: 9 }, mana: 12, cooldown: 4, range: 2.2, radius: 2, lifetime: 2, tick: 0.5, status: burn }),
  skill({ id: "ashen_shout", classId: "ashen", tree: "Rempart", name: "Cri de fer", desc: "+40 armure et +10 % physique, 6 s.", delivery: "self", mana: 12, cooldown: 8, buff: no("iron", { armor: 40, dmg: 0.1 }) }),
  skill({ id: "ashen_posture", classId: "ashen", tree: "Rempart", name: "Posture", desc: "+80 armure, −15 % vitesse, 8 s.", delivery: "self", stamina: 10, cooldown: 10, buff: no("posture", { armor: 80, move: -0.15 }) }),
  skill({ id: "ashen_riposte", classId: "ashen", tree: "Rempart", name: "Riposte", desc: "Passif. 20 % de renvoyer la moitié d’un coup physique.", delivery: "self", passive: "riposte", cooldown: 0 }),
  skill({ id: "ashen_second_wind", classId: "ashen", tree: "Rempart", name: "Second souffle", desc: "Passif. Un mort te rend 8 % de vie.", delivery: "self", passive: "second_wind", cooldown: 0 }),
  skill({ id: "ashen_hunt", classId: "ashen", tree: "Cri", name: "Cri de chasse", desc: "+20 % vitesse d’attaque, 6 s.", delivery: "self", mana: 10, cooldown: 8, buff: no("hunt", { as: 0.2 }) }),
  skill({ id: "ashen_shatter", classId: "ashen", tree: "Cri", name: "Brisure", desc: "Coup de brisure : étourdit 0,6 s et ouvre une fenêtre.", delivery: "arc", tags: ["axe", "mace", "sword", "unarmed"], weaponScale: 1.1, stamina: 14, cooldown: 3.2, range: 2, arc: 80, status: no("stun", { stun: 0.6 }) }),
  skill({ id: "ashen_banner", classId: "ashen", tree: "Cri", name: "Bannière", desc: "Zone plantée : +10 % dégâts subis, 8 s.", delivery: "zone", mana: 16, cooldown: 12, range: 3, radius: 3.2, lifetime: 8, tick: 1, delay: 0.2, status: no("mark", { taken: 0.1, dps: 0 }) }),
  skill({ id: "ashen_vaultcry", classId: "ashen", tree: "Cri", name: "Cri du caveau", desc: "Peur autour de toi, 1,2 s.", delivery: "nova", mana: 18, cooldown: 14, radius: 4, status: no("fear", { fear: 1.2 }) }),

  skill({ id: "lector_bolt", classId: "lector", tree: "Sceau", name: "Éclat", desc: "Trait de feu rapide.", delivery: "projectile", flat: { type: "fire", min: 7, max: 11 }, mana: 6, cooldown: 0.35, range: 12, speed: 14, lifetime: 1.2 }),
  skill({ id: "lector_name", classId: "lector", tree: "Sceau", name: "Nom", desc: "L’éclat perce une cible de plus.", delivery: "projectile", flat: { type: "fire", min: 8, max: 12 }, mana: 8, cooldown: 0.55, range: 12, speed: 14, lifetime: 1.2, pierce: 1 }),
  skill({ id: "lector_halo", classId: "lector", tree: "Sceau", name: "Halo", desc: "Nova de feu autour de toi.", delivery: "nova", flat: { type: "fire", min: 8, max: 14 }, mana: 14, cooldown: 4, radius: 3.5 }),
  skill({ id: "lector_verdict", classId: "lector", tree: "Sceau", name: "Verdict", desc: "Trois impacts en ligne, devant toi.", delivery: "projectile", flat: { type: "fire", min: 6, max: 9 }, mana: 16, cooldown: 3.5, range: 10, speed: 16, count: 3, spread: 0, pierce: 2 }),
  skill({ id: "lector_ember", classId: "lector", tree: "Ruine", name: "Braise", desc: "Le sol brûle là où tu vises.", delivery: "zone", flat: { type: "fire", min: 5, max: 5 }, mana: 14, cooldown: 3.5, range: 9, radius: 2.2, lifetime: 2.5, tick: 0.5, status: burn }),
  skill({ id: "lector_frost", classId: "lector", tree: "Ruine", name: "Gel", desc: "Zone qui ralentit de 30 %.", delivery: "zone", flat: { type: "cold", min: 3, max: 5 }, mana: 12, cooldown: 4, range: 9, radius: 2.4, lifetime: 3, tick: 0.5, status: no("chill", { slow: 0.3 }) }),
  skill({ id: "lector_well", classId: "lector", tree: "Ruine", name: "Puits", desc: "Aspire les corps de 1,5 m, puis blesse.", delivery: "zone", flat: { type: "shadow", min: 8, max: 12 }, mana: 16, cooldown: 6, range: 9, radius: 3, lifetime: 1.2, tick: 0.6, delay: 0.35, pull: 1.5 }),
  skill({ id: "lector_collapse", classId: "lector", tree: "Ruine", name: "Effondrement", desc: "Gros impact. Le cercle est long à croire.", delivery: "zone", flat: { type: "physical", min: 18, max: 28 }, mana: 20, cooldown: 6, range: 9, radius: 2.6, lifetime: 0.4, tick: 0.4, delay: 0.6 }),
  skill({ id: "lector_mark", classId: "lector", tree: "Maléfice", name: "Marque", desc: "La cible subit +12 % de dégâts, 6 s.", delivery: "projectile", flat: { type: "shadow", min: 2, max: 4 }, mana: 8, cooldown: 3, speed: 16, lifetime: 1, status: no("mark", { taken: 0.12 }) }),
  skill({ id: "lector_weak", classId: "lector", tree: "Maléfice", name: "Faiblesse", desc: "−30 d’armure, 5 s.", delivery: "projectile", flat: { type: "shadow", min: 2, max: 3 }, mana: 8, cooldown: 4, speed: 16, status: no("weak", { armor: -30 }) }),
  skill({ id: "lector_snare", classId: "lector", tree: "Maléfice", name: "Entrave", desc: "Ralentit de 40 %, 3 s.", delivery: "projectile", flat: { type: "cold", min: 2, max: 4 }, mana: 8, cooldown: 3.5, speed: 16, status: no("snare", { slow: 0.4 }) }),
  skill({ id: "lector_erase", classId: "lector", tree: "Maléfice", name: "Nom effacé", desc: "Si la cible est marquée, +20 d’ombre.", delivery: "projectile", flat: { type: "shadow", min: 10, max: 14 }, mana: 14, cooldown: 2.5, speed: 15, execute: false }),

  skill({ id: "night_cut", classId: "nightwire", tree: "Lame", name: "Entaille", desc: "Coup court, très fréquent.", delivery: "arc", tags: ["dagger", "sword", "unarmed"], weaponScale: 0.85, stamina: 8, cooldown: 0.38, range: 1.7, arc: 70 }),
  skill({ id: "night_backstab", classId: "nightwire", tree: "Lame", name: "Dos", desc: "×1,6 dans le demi-plan arrière.", delivery: "arc", tags: ["dagger", "sword", "unarmed"], weaponScale: 1.15, stamina: 12, cooldown: 1.4, range: 1.7, arc: 70, backstab: true }),
  skill({ id: "night_bleedcut", classId: "nightwire", tree: "Lame", name: "Saignée", desc: "Ouvre une plaie qui goutte.", delivery: "arc", tags: ["dagger", "sword"], weaponScale: 0.7, stamina: 10, cooldown: 1.6, range: 1.7, arc: 60, status: { ...bleed, dps: 4 } }),
  skill({ id: "night_gullet", classId: "nightwire", tree: "Lame", name: "Goulet", desc: "Seul à seul : trois coups à 40 %.", delivery: "arc", tags: ["dagger", "sword"], weaponScale: 0.9, stamina: 16, cooldown: 3, range: 1.8, arc: 50, isolated: true }),
  skill({ id: "night_knife", classId: "nightwire", tree: "Trait", name: "Couteau", desc: "Lame jetée. Saigne un peu.", delivery: "projectile", tags: ["dagger", "sword", "unarmed"], weaponScale: 0.55, flat: { type: "physical", min: 3, max: 5 }, stamina: 10, cooldown: 0.55, range: 11, speed: 18, lifetime: 0.8, status: bleed }),
  skill({ id: "night_fan", classId: "nightwire", tree: "Trait", name: "Volée", desc: "Trois couteaux en éventail.", delivery: "projectile", tags: ["dagger", "unarmed"], weaponScale: 0.4, flat: { type: "physical", min: 2, max: 4 }, stamina: 16, cooldown: 2.2, speed: 16, lifetime: 0.7, count: 3, spread: 20 }),
  skill({ id: "night_rain", classId: "nightwire", tree: "Trait", name: "Pluie", desc: "Couteaux qui tombent dans un cercle.", delivery: "zone", flat: { type: "physical", min: 4, max: 7 }, stamina: 14, mana: 4, cooldown: 4, range: 9, radius: 2.3, lifetime: 2, tick: 0.45 }),
  skill({ id: "night_wire", classId: "nightwire", tree: "Trait", name: "Fil", desc: "Un trait qui traverse la file.", delivery: "projectile", tags: ["dagger"], weaponScale: 0.5, flat: { type: "physical", min: 4, max: 6 }, stamina: 12, cooldown: 2, speed: 20, lifetime: 0.9, pierce: 3 }),
  skill({ id: "night_smoke", classId: "nightwire", tree: "Alchimie", name: "Fumée", desc: "Tu disparais 1,5 s. Frapper rompt le voile.", delivery: "self", stamina: 14, cooldown: 7, stealth: 1.5 }),
  skill({ id: "night_vial", classId: "nightwire", tree: "Alchimie", name: "Fiole", desc: "Nuage de poison.", delivery: "zone", flat: { type: "poison", min: 3, max: 5 }, mana: 12, cooldown: 4, range: 8, radius: 2.1, lifetime: 3, tick: 0.5, status: poison }),
  skill({ id: "night_oil", classId: "nightwire", tree: "Alchimie", name: "Huile", desc: "Flaque de feu à tes pieds.", delivery: "zone", flat: { type: "fire", min: 5, max: 8 }, mana: 10, cooldown: 4, range: 1.2, radius: 2, lifetime: 3, tick: 0.5, status: burn }),
  skill({ id: "night_distill", classId: "nightwire", tree: "Alchimie", name: "Distillation", desc: "Boit une fiole : l’effet est doublé.", delivery: "self", cooldown: 8, consumePotion: true }),
]

SKILLS.push(...NATIVE_SKILLS)

export const SKILL_MAP = Object.fromEntries(SKILLS.map((s) => [s.id, s])) as Record<string, SkillDef>

export const BASE_MAP = Object.fromEntries(BASES.map((b) => [b.id, b])) as Record<string, ItemBase>

export const AFFIX_MAP = Object.fromEntries(AFFIXES.map((a) => [a.id, a])) as Record<string, Affix>

export const RARITY_NAME: Record<string, string> = {
  normal: "commun",
  magic: "magie",
  rare: "rare",
  epic: "épique",
  legendary: "légendaire",
}

export const RARITY_COLOR: Record<string, string> = {
  normal: "#cfc6b8",
  magic: "#6aa8ff",
  rare: "#f4d35e",
  epic: "#c77dff",
  legendary: "#ff7a18",
}

export const SLOT_NAME: Record<string, string> = {
  weapon: "Arme",
  offhand: "Main gauche",
  helm: "Tête",
  chest: "Torse",
  gloves: "Gants",
  boots: "Bottes",
  amulet: "Amulette",
  ring: "Anneau",
}

export const TYPE_NAME: Record<DamageType, string> = {
  physical: "physique",
  fire: "feu",
  cold: "froid",
  lightning: "foudre",
  poison: "poison",
  shadow: "ombre",
}

export function xpToNext(level: number): number {
  return Math.floor(40 * Math.pow(level, 1.7))
}

export function clamp(v: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, v))
}
