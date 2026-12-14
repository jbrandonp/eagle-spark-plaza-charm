import {claimContract,specializationMultiplier,type FloorContract} from "./rpg"
import {NATIVE_ENDGAME} from "./muse-content"
import { behindTarget, hitChance, inArc, inCircle, inLine, mitigate } from "./combat"
import {
  AFFIX_MAP,
  BASE_MAP,
  BARKS,
  CLASSES,
  ELITE_AFFIXES,
  ENEMIES,
  FLOORS,
  MUTATORS,
  SKILL_MAP,
  TILE,
  clamp,
  xpToNext,
} from "./data"
import { generateValidated, tileWorld, type FloorPlan } from "./dungeon"
import { makeStarter, reserveItemIds, rollItem, rollRarity, sellValue } from "./loot"
import { astar, center, lineOfSight, tileAt } from "./path"
import { fnv1a32, makeRng, type Rng } from "./rng"
import type { ClassId, DamageType, Item, Rarity, SkillDef, StatusInst } from "./types"
import { derive, type Derived } from "./stats"
import { basicReward, floorMutator, maxSkillRank, skillUnlockLevel, FEEL, VOW_RULE, UNIQUE_GUIDANCE } from "./design"
import { freshMetrics, type RunMetrics } from "./metrics"
import { LORE, LORE_MAP } from "./narrative"
export { derive } from "./stats"
export type { Derived } from "./stats"

const INV_SQRT = Math.SQRT1_2
const UP = { x: -INV_SQRT, z: -INV_SQRT }
const RIGHT = { x: INV_SQRT, z: -INV_SQRT }

export type Equip = {
  weapon: Item | null
  offhand: Item | null
  helm: Item | null
  chest: Item | null
  gloves: Item | null
  boots: Item | null
  amulet: Item | null
  ring: Item | null
  ring2: Item | null
}

export type Actor = {
  id: string
  enemyId: string
  name: string
  rank: "normal" | "elite" | "guardian" | "boss"
  affix: string | null
  x: number
  z: number
  facing: number
  hp: number
  maxHp: number
  radius: number
  defense: number
  armor: number
  resist: number
  dmg: [number, number]
  dmgType: DamageType
  move: number
  aggroR: number
  range: number
  attack: "circle" | "line" | "projectile" | "boss"
  telegraph: number
  recoverT: number
  color: string
  aggro: boolean
  homeX: number
  homeZ: number
  leash: number
  cd: number
  recover: number
  hurt: number
  dead: boolean
  summoned: boolean
  path: { x: number; z: number }[]
  pathCd: number
  bellT: number
  spikeT: number
  summonT: number
  phaseSaid: number
  mlvl: number
}

export type Drop = { id: string; x: number; z: number; item: Item | null; gold: number }
export type Packet = {
  t: number
  delay: number
  applied: boolean
  x: number
  z: number
  dirx: number
  dirz: number
  shape: "circle" | "line" | "tile"
  launchProjectile?: boolean
  persistAfterDeath?: boolean
  radius: number
  length: number
  width: number
  dmg: number
  type: DamageType
  from: string
}
export type Zone = {
  x: number
  z: number
  r: number
  life: number
  age: number
  tick: number
  acc: number
  delay: number
  dmg: number
  type: DamageType
  from: string
  skillId: string
  rank: number
  status: SkillDef["status"]
  pull: number
  pulled: boolean
}
export type Proj = {
  x: number
  z: number
  vx: number
  vz: number
  life: number
  dmg: number
  type: DamageType
  pierce: number
  hits: string[]
  from: string
  skillId: string
  status: SkillDef["status"]
  split: boolean
  friendly: boolean
}

export type Player = {
  x: number
  z: number
  facing: number
  hp: number
  mana: number
  stamina: number
  stamPause: number
  level: number
  xp: number
  unspent: number
  skillPoints: number
  attrs: { str: number; dex: number; int: number; vit: number; nrg: number }
  ranks: Record<string, number>
  bar: { primary: string; secondary: string }
  equip: Equip
  inv: (Item | null)[]
  stash: (Item | null)[]
  potions: ["hp" | "mana" | null, "hp" | "mana" | null]
  potionCd: number
  iframes: number
  dodgeT: number
  dodgeX: number
  dodgeZ: number
  swing: { t: number; dur: number; hit: boolean; skillId: string | null; aim: number } | null
  cds: Record<string, number>
  statuses: StatusInst[]
  stealth: number
  shred: boolean
  bell: number
  speed: number
  hurt: number
  lunge: number
}

export type World = {
  mode: "title" | "play" | "dead" | "win"
  overlay: "none" | "inv" | "char" | "map" | "pause" | "level" | "shrine" | "talk" | "stash" | "descent" | "lore"
  classId: ClassId
  seed: number
  floorIndex: number
  floorName: string
  mutator: string | null
  mutatorPrev: string | null
  vow: boolean
  metrics: RunMetrics
  cleared: boolean[]
  campaignLength: 4 | 10
  challengeTier: number
  highestChallenge: number
  essence: number
  bestiary: Record<string,number>
  specialization:string
  floorContract:FloorContract|null
  rewardedObjectives:string[]
  rewardedEnemies:string[]
  gold: number
  stashGold: number
  player: Player
  actors: Actor[]
  drops: Drop[]
  packets: Packet[]
  zones: Zone[]
  projs: Proj[]
  traps: { tx: number; tz: number; cd: number; t: number }[]
  tiles: Uint8Array
  mapW: number
  mapH: number
  revealed: Uint8Array
  stairs: { x: number; z: number }
  gate: { x: number; z: number }
  shrine: { x: number; z: number; id: string; used: boolean } | null
  cracked: { tx: number; tz: number; hp: number } | null
  secret: { x: number; z: number } | null
  chests: { x: number; z: number; opened: boolean; kind: "treasure" | "boss" }[]
  sexton: { x: number; z: number }
  well: { x: number; z: number }
  townStash: { x: number; z: number }
  townGate: { x: number; z: number }
  objectiveDead: boolean
  arena: { x: number; z: number; w: number; h: number } | null
  locked: boolean
  camX: number
  camZ: number
  zoom: number
  time: number
  hitstop: number
  shake: number
  texts: { x: number; z: number; t: number; text: string; color: string }[]
  motes: { x: number; z: number; vx: number; vz: number; t: number; color: string }[]
  log: string
  bark: string
  questDone: boolean
  loreSeen: string[]
  loreNodes: {id:string;x:number;z:number}[]
  currentLore: string | null
  exitWarning: boolean
  pointerX: number
  pointerY: number
  aimX: number
  aimZ: number
  keys: Set<string>
  qa: Set<string>
  joyX: number
  joyY: number
  click: { button: number } | null
  edge: Set<string>
  dest: { x: number; z: number } | null
  targetId: string | null
  targetDropId: string | null
  viewW: number
  viewH: number
  rng: Rng
  dropN: number
  entryGold: number
  dirty: boolean
  thick: boolean
  useHitstop: boolean
  sfx: boolean
  music: boolean
  volume: number
  reduceMotion: boolean
  dodgeRecovery: number
  dodgeBuffer: number
  skillBuffer: {slot: "primary" | "secondary"; left: number} | null
  deathCause: string
  levelPulse: number
  town: boolean
}

const emptyEquip = (): Equip => ({
  weapon: null,
  offhand: null,
  helm: null,
  chest: null,
  gloves: null,
  boots: null,
  amulet: null,
  ring: null,
  ring2: null,
})

function say(w: World, text: string) {
  w.log = text
}

function mote(w: World, x: number, z: number, color: string, n = 6) {
  for (let i = 0; i < n; i++) {
    const a = w.rng.next() * Math.PI * 2
    const s = 1 + w.rng.next() * 3
    w.motes.push({ x, z, vx: Math.cos(a) * s, vz: Math.sin(a) * s, t: 0.35, color })
  }
}

function floatText(w: World, x: number, z: number, text: string, color: string) {
  w.texts.push({ x, z: z - 0.2, t: 0.8, text, color })
}

function statusOf(src: NonNullable<SkillDef["status"]>, type: DamageType, rank: number): StatusInst {
  return {
    id: src.id,
    left: src.stun || src.fear || (src.id === "burn" ? 2 : src.id === "mark" ? 6 : src.id === "snare" ? 3 : src.dps > 0 ? 3 : 5),
    tick: 0.5,
    tickAcc: 0,
    dps: src.dps * (1 + 0.15 * (rank - 1)),
    type,
    slow: src.slow,
    taken: src.taken,
    armor: src.armor,
    dmg: src.dmg,
    as: src.as,
    move: src.move,
    stun: src.stun,
    fear: src.fear,
  }
}

function addStatus(list: StatusInst[], s: StatusInst) {
  const prev = list.find((x) => x.id === s.id)
  if (prev) {
    prev.left = Math.max(prev.left, s.left)
    prev.dps = Math.max(prev.dps, s.dps)
    prev.slow = Math.max(prev.slow, s.slow)
    prev.taken = Math.max(prev.taken, s.taken)
    return
  }
  list.push(s)
}

function slowOf(list: StatusInst[]) {
  let s = 0
  for (const st of list) s = Math.max(s, st.slow)
  return s
}

function takenOf(list: StatusInst[]) {
  let s = 0
  for (const st of list) s += st.taken
  return s
}

function buffMod(list: StatusInst[]) {
  let armor = 0
  let dmg = 0
  let as = 0
  let move = 0
  for (const st of list) {
    armor += st.armor
    dmg += st.dmg
    as += st.as
    move += st.move
  }
  return { armor, dmg, as, move }
}

export function makePlayer(classId: ClassId): Player {
  const c = CLASSES[classId]
  const equip = emptyEquip()
  equip.weapon = makeStarter(c.weapon)
  const p: Player = {
    x: 0,
    z: 0,
    facing: Math.PI / 4,
    hp: 1,
    mana: 1,
    stamina: 100,
    stamPause: 0,
    level: 1,
    xp: 0,
    unspent: 0,
    skillPoints: 0,
    attrs: { ...c.attrs },
    ranks: { [c.primary]: 1, [c.secondary]: 1 },
    bar: { primary: c.primary, secondary: c.secondary },
    equip,
    inv: Array.from({ length: 40 }, () => null),
    stash: Array.from({ length: 60 }, () => null),
    potions: ["hp", "mana"],
    potionCd: 0,
    iframes: 0,
    dodgeT: 0,
    dodgeX: 0,
    dodgeZ: 0,
    swing: null,
    cds: {},
    statuses: [],
    stealth: 0,
    shred: false,
    bell: 0,
    speed: 0,
    hurt: 0,
    lunge: 0,
  }
  return p
}

export function createWorld(classId: ClassId, seed: number, extended = false): World {
  const w: World = {
    mode: "play",
    overlay: "none",
    classId,
    seed,
    floorIndex: 0,
    floorName: "Cimetière de Veyre",
    mutator: null,
    mutatorPrev: null,
    vow: false,
    metrics: freshMetrics(),
    cleared: Array.from({length:extended?11:5},()=>false),
    campaignLength:extended?10:4,challengeTier:0,highestChallenge:0,essence:0,bestiary:{},specialization:"",floorContract:null,rewardedObjectives:[],rewardedEnemies:[],
    gold: 0,
    stashGold: 0,
    player: makePlayer(classId),
    actors: [],
    drops: [],
    packets: [],
    zones: [],
    projs: [],
    traps: [],
    tiles: new Uint8Array(0),
    mapW: 0,
    mapH: 0,
    revealed: new Uint8Array(0),
    stairs: { x: 0, z: 0 },
    gate: { x: 0, z: 0 },
    shrine: null,
    cracked: null,
    secret: null,
    chests: [],
    sexton: { x: 0, z: 0 },
    well: { x: 0, z: 0 },
    townStash: { x: 0, z: 0 },
    townGate: { x: 0, z: 0 },
    objectiveDead: true,
    arena: null,
    locked: false,
    camX: 0,
    camZ: 0,
    zoom: 1,
    time: 0,
    hitstop: 0,
    shake: 0,
    texts: [],
    motes: [],
    log: "Le Sexton t’attend près de la lanterne.",
    bark: BARKS[0]!,
    questDone: false,
    loreSeen: [],
    loreNodes: [],
    currentLore: null,
    exitWarning: false,
    pointerX: 0,
    pointerY: 0,
    aimX: 0,
    aimZ: 0,
    keys: new Set(),
    qa: new Set(),
    joyX: 0,
    joyY: 0,
    click: null,
    edge: new Set(),
    dest: null,
    targetId: null,
    targetDropId: null,
    viewW: 1280,
    viewH: 720,
    rng: makeRng(fnv1a32(`run:${seed}:${classId}`)),
    dropN: 0,
    entryGold: 0,
    dirty: true,
    thick: false,
    useHitstop: true,
    sfx: true,
    music: false,
    volume: 0.6,
    reduceMotion: false,
    dodgeRecovery: 0,
    dodgeBuffer: 0,
    skillBuffer: null,
    deathCause: "",
    levelPulse: 0,
    town: true,
  }
  const d = derive(w)
  w.player.hp = d.maxHp
  w.player.mana = d.maxMana
  enterTown(w)
  return w
}

function fillRect(tiles: Uint8Array, mw: number, x: number, z: number, w: number, h: number, v: number) {
  for (let zz = z; zz < z + h; zz++) for (let xx = x; xx < x + w; xx++) tiles[zz * mw + xx] = v
}

function resetTransient(w: World) {
  w.player.swing = null
  w.player.dodgeT = 0
  w.player.iframes = 0
  w.player.speed = 0
  w.dodgeRecovery = 0
  w.dodgeBuffer = 0
  w.skillBuffer = null
  w.currentLore = null
  w.exitWarning = false
  w.edge.clear()
  w.click = null
  w.hitstop = 0
}

export function enterTown(w: World) {
  resetTransient(w)
  w.overlay = "none"
  w.town = true
  w.loreNodes=[]
  w.floorIndex = 0
  w.floorName = "Cimetière de Veyre"
  w.mutator = null
  w.vow = false
  w.targetDropId = null
  w.dest = null
  w.targetId = null
  w.actors = []
  w.drops = []
  w.packets = []
  w.zones = []
  w.projs = []
  w.traps = []
  w.objectiveDead = true
  w.locked = false
  w.arena = null
  w.shrine = null
  w.cracked = null
  const mw = 22
  const mh = 16
  const tiles = new Uint8Array(mw * mh)
  fillRect(tiles, mw, 1, 1, 20, 14, 1)
  fillRect(tiles, mw, 3, 2, 3, 3, 0)
  fillRect(tiles, mw, 16, 2, 3, 2, 0)
  w.tiles = tiles
  w.mapW = mw
  w.mapH = mh
  w.revealed = new Uint8Array(mw * mh)
  w.revealed.fill(1)
  const p = tileWorld(8, 8)
  w.player.x = p.x
  w.player.z = p.z
  w.camX = p.x
  w.camZ = p.z
  w.sexton = tileWorld(6, 5)
  w.well = tileWorld(11, 6)
  w.townStash = tileWorld(14, 5)
  w.townGate = tileWorld(11, 12)
  w.stairs = w.townGate
  w.gate = w.townGate
  w.chests = []
  say(w, "Veyre. La trappe est au sud. Le Sexton ne soigne qu’ici.")
}

export function nextDescent(w: World): { index: number; mutator: string | null } | null {
  const start=w.challengeTier>0?NATIVE_ENDGAME.start:1
  const end=w.challengeTier>0?8:w.campaignLength
  const index = w.town ? w.cleared.findIndex((c, i) => i >= start && i<=end && !c) : w.floorIndex + 1
  if (index < start || index > end) return null
  return { index, mutator: floorMutator(w.seed, index) }
}
export function descend(w: World, vow = false) {
  if (w.overlay !== "descent" || (!w.town && !w.objectiveDead)) return
  const next = nextDescent(w)
  if (!next) return
  if (!w.town) {claimContract(w);w.cleared[w.floorIndex] = true}
  w.overlay = "none"
  enterFloor(w, next.index, next.mutator, vow)
}
export function canStartTownChallenge(w:World):boolean {
  return w.town&&w.mode==='play'&&w.campaignLength===10&&w.challengeTier<NATIVE_ENDGAME.maximumTier&&(w.challengeTier===0?w.cleared[10]===true:w.highestChallenge===w.challengeTier)
}
export function startChallenge(w:World):boolean {
  if(w.campaignLength!==10||w.challengeTier>=NATIVE_ENDGAME.maximumTier)return false
  const early=w.challengeTier===0&&w.floorIndex===8&&w.objectiveDead&&w.mode==="play"&&w.overlay==="descent"
  const won=w.mode==="win"&&w.highestChallenge===w.challengeTier&&(w.floorIndex===10||w.floorIndex===8)
  if(!early&&!won&&!canStartTownChallenge(w))return false
  if(early){claimContract(w);w.cleared[8]=true}
  w.challengeTier++;w.cleared[7]=false;w.cleared[8]=false;w.mode="play";enterFloor(w,7);return true
}
function finishCampaign(w:World):void {
  claimContract(w)
  w.cleared[w.floorIndex]=true
  if(w.challengeTier>w.highestChallenge){w.highestChallenge=w.challengeTier;w.essence+=3+w.challengeTier}
  w.mode="win";say(w,w.challengeTier>0?"Palier "+w.challengeTier+" vaincu.":"Les derniers noms sont rendus.")
}
function rollMutator(w: World, floorIndex: number): string | null {
  return floorMutator(w.seed, floorIndex)
}

function spawnActor(w: World, plan: FloorPlan, s: FloorPlan["spawns"][number], floorIndex: number): Actor {
  const def = ENEMIES[s.enemyId]!
  const home = def.home
  let hp = def.hp * (1 + 0.18 * Math.max(0, floorIndex - home))
  let dmg0 = def.dmg[0] * (1 + 0.1 * Math.max(0, floorIndex - home))
  let dmg1 = def.dmg[1] * (1 + 0.1 * Math.max(0, floorIndex - home))
  let move = def.move
  let tel = def.telegraph
  let armor = def.armor
  let resist = 0
  if (s.rank === "elite") {
    hp *= 1.8
    dmg0 *= 1.15
    dmg1 *= 1.15
  }
  if (s.rank === "guardian") {
    hp *= 2.2
    dmg0 *= 1.2
    dmg1 *= 1.2
  }
  if (s.affix === "swift") {
    move *= 1.35
    tel *= 0.85
  }
  if (s.affix === "brutal") {
    dmg0 *= 1.4
    dmg1 *= 1.4
    move *= 0.9
  }
  if (s.affix === "warded") {
    armor += 40
    resist += 0.15
  }
  if (w.mutator === "tithe") hp *= 1.15
  if(w.challengeTier>0){hp*=1+NATIVE_ENDGAME.hpPerTier*w.challengeTier;dmg0*=1+NATIVE_ENDGAME.damagePerTier*w.challengeTier;dmg1*=1+NATIVE_ENDGAME.damagePerTier*w.challengeTier}
  const pos = tileWorld(s.tx, s.tz)
  const aff = ELITE_AFFIXES.find((a) => a.id === s.affix)
  const guardianNames = ["Gardien du seuil", "Chœur des cryptes", "Acolyte de la cloche"]
  const name = s.rank === "guardian" ? guardianNames[floorIndex - 1] ?? def.name : aff ? `${aff.name} ${def.name}` : def.name
  return {
    id: s.stableId,
    enemyId: s.enemyId,
    name,
    rank: s.rank,
    affix: s.affix,
    x: pos.x,
    z: pos.z,
    facing: Math.PI,
    hp: Math.round(hp),
    maxHp: Math.round(hp),
    radius: def.radius,
    defense: def.defense,
    armor,
    resist,
    dmg: [dmg0, dmg1],
    dmgType: def.dmgType,
    move,
    aggroR: def.aggro,
    range: def.range,
    attack: def.attack,
    telegraph: tel,
    recoverT: def.recover,
    color: def.color,
    aggro: s.rank === "boss",
    homeX: pos.x,
    homeZ: pos.z,
    leash: 0,
    cd: 0.4,
    recover: 0,
    hurt: 0,
    dead: false,
    summoned: false,
    path: [],
    pathCd: 0,
    bellT: 1.2,
    spikeT: 3,
    summonT: 4,
    phaseSaid: 0,
    mlvl: floorIndex + 1 + (s.rank === "boss" ? 2 : 0),
  }
}

export function enterFloor(w: World, index: number, savedMutator?: string | null, vow = false) {
  resetTransient(w)
  w.overlay = "none"
  w.vow = vow
  const mut = savedMutator === undefined ? rollMutator(w, index) : savedMutator
  w.mutatorPrev = mut
  const plan = generateValidated(index, w.challengeTier>0?fnv1a32("tier:"+w.seed+":"+w.challengeTier):w.seed, mut)
  w.town = false
  w.floorIndex = index
  if(w.floorContract&&(w.floorContract.floor!==index||w.floorContract.tier!==w.challengeTier))w.floorContract=null
  w.floorName = FLOORS[index - 1]!.name
  w.mutator = mut
  w.tiles = plan.tiles
  w.mapW = plan.width
  w.mapH = plan.height
  w.revealed = new Uint8Array(plan.width * plan.height)
  w.actors = plan.spawns.map((s) => spawnActor(w, plan, s, index))
  w.drops = []
  w.packets = []
  w.zones = []
  w.projs = []
  w.traps = plan.traps.map((t) => ({ ...t, cd: 0, t: 0 }))
  const st = tileWorld(plan.start.tx, plan.start.tz)
  w.player.x = st.x
  w.player.z = st.z
  w.player.hp = derive(w).maxHp
  w.player.mana = derive(w).maxMana
  w.player.stamina = 100
  w.camX = st.x
  w.camZ = st.z
  w.gate = tileWorld(plan.start.tx, plan.start.tz)
  w.stairs = tileWorld(plan.boss.tx, plan.boss.tz)
  w.objectiveDead = false
  w.locked = false
  w.dest = null
  w.targetId = null
  w.targetDropId = null
  const bossRoom = plan.rooms.find((r) => r.kind === "boss")
  w.arena = bossRoom
    ? { x: bossRoom.x * TILE, z: bossRoom.z * TILE, w: bossRoom.w * TILE, h: bossRoom.h * TILE }
    : null
  w.shrine = plan.shrine
    ? { ...tileWorld(plan.shrine.tx, plan.shrine.tz), id: plan.shrine.id, used: false }
    : null
  w.cracked = plan.cracked ? { ...plan.cracked, hp: 3 } : null
  w.secret = plan.secret ? tileWorld(plan.secret.tx, plan.secret.tz) : null
  w.chests = []
  const treasure = plan.rooms.find((r) => r.kind === "treasure")
  if (treasure) {
    const c = tileWorld(treasure.x + Math.floor(treasure.w / 2), treasure.z + Math.floor(treasure.h / 2))
    w.chests.push({ ...c, opened: false, kind: "treasure" })
  }
  if (plan.fallback) say(w, "L’étage s’est refermé en ligne droite. Ça reste un caveau.")
  else {
    const m = MUTATORS.find((x) => x.id === mut)
    say(w, m ? `${w.floorName} — ${m.name}. ${m.line}` : `${w.floorName}. La sortie se verrouillera derrière le gardien.`)
  }
  const rooms=plan.rooms.filter(r=>r.kind==="start"||r.kind==="combat"||r.kind==="boss")
  w.loreNodes=LORE.filter(l=>l.floor===index).flatMap((l,i)=>{const room=rooms[i%rooms.length];if(!room)return [];return [{id:l.id,...tileWorld(room.x+1,room.z+1)}]})
  w.entryGold = w.gold
  reveal(w)
  w.dirty = true
}

function blocked(w: World, x: number, z: number, radius: number): boolean {
  const ts = TILE
  const x0 = Math.floor((x - radius) / ts)
  const x1 = Math.floor((x + radius) / ts)
  const z0 = Math.floor((z - radius) / ts)
  const z1 = Math.floor((z + radius) / ts)
  for (let tz = z0; tz <= z1; tz++) {
    for (let tx = x0; tx <= x1; tx++) {
      if (tx < 0 || tz < 0 || tx >= w.mapW || tz >= w.mapH) return true
      const t = w.tiles[tz * w.mapW + tx]
      if (t === 1) {
        if (w.locked && w.arena) {
          const cx = (tx + 0.5) * ts
          const cz = (tz + 0.5) * ts
          if (cx < w.arena.x || cz < w.arena.z || cx > w.arena.x + w.arena.w || cz > w.arena.z + w.arena.h)
            return true
        }
        continue
      }
      const minX = tx * ts
      const minZ = tz * ts
      const maxX = minX + ts
      const maxZ = minZ + ts
      const qx = clamp(x, minX, maxX)
      const qz = clamp(z, minZ, maxZ)
      if ((x - qx) ** 2 + (z - qz) ** 2 < radius * radius) return true
    }
  }
  return false
}

function slide(w: World, x: number, z: number, dx: number, dz: number, r: number) {
  const count = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.25))
  const sx = dx / count
  const sz = dz / count
  for (let i=0;i<count;i++) {
    if (!blocked(w, x + sx, z + sz, r)) { x += sx; z += sz }
    else if (!blocked(w, x + sx, z, r)) x += sx
    else if (!blocked(w, x, z + sz, r)) z += sz
  }
  return {x,z}
}

type RouteCache = { tiles: Uint8Array; goal: string; locked: boolean; path: {x:number;z:number}[]; refresh: number }
const playerRoutes = new WeakMap<World, RouteCache>()
// A* uses the same arena limits as collision.
export function routeTiles(w:World):Uint8Array{
  if(!w.locked||!w.arena)return w.tiles
  const ar=w.arena,tiles=w.tiles.slice()
  for(let tz=0;tz<w.mapH;tz++)for(let tx=0;tx<w.mapW;tx++){
    const c=center(tx,tz)
    if(c.x<ar.x||c.x>ar.x+ar.w||c.z<ar.z||c.z>ar.z+ar.h)tiles[tz*w.mapW+tx]=0
  }
  return tiles
}
function safeLootPoint(w:World,x:number,z:number,origin:{x:number;z:number}):{x:number;z:number}{
  if(!blocked(w,x,z,.38))return {x,z}
  const t=tileAt(origin.x,origin.z),c=center(t.tx,t.tz)
  if(!blocked(w,c.x,c.z,.38))return c
  return {x:origin.x,z:origin.z}
}
// Tile visibility alone is not enough for a circular actor at a corner.
function clearWalkLine(w:World,x:number,z:number,tx:number,tz:number,r=.38):boolean{
  const distance=Math.hypot(tx-x,tz-z),steps=Math.max(1,Math.ceil(distance/.35))
  for(let i=1;i<=steps;i++){const f=i/steps;if(blocked(w,x+(tx-x)*f,z+(tz-z)*f,r))return false}
  return true
}
function navigate(w: World, x: number, z: number, speed: number, dt: number) {
  const p=w.player,from=tileAt(p.x,p.z),to=tileAt(x,z)
  const goal=`${to.tx}:${to.tz}`
  let waypoint={x,z},cached=playerRoutes.get(w)
  const direct=Math.hypot(x-p.x,z-p.z)<=12&&lineOfSight(w.tiles,w.mapW,w.mapH,from,to)&&clearWalkLine(w,p.x,p.z,x,z)
  if(!direct){
    if(!cached||cached.tiles!==w.tiles||cached.goal!==goal||cached.locked!==w.locked||w.time>=cached.refresh){
      const path=astar(routeTiles(w),w.mapW,w.mapH,from,to).map(t=>center(t.tx,t.tz))
      // Recenter inside the current tile before taking a turn around a corner.
      if(path[0]&&!clearWalkLine(w,p.x,p.z,path[0].x,path[0].z))path.unshift(center(from.tx,from.tz))
      cached={tiles:w.tiles,goal,locked:w.locked,path,refresh:w.time+.35};playerRoutes.set(w,cached)
    }
    while(cached.path[0]&&Math.hypot(cached.path[0].x-p.x,cached.path[0].z-p.z)<.12)cached.path.shift()
    if(cached.path[0])waypoint=cached.path[0]
    else if(from.tx===to.tx&&from.tz===to.tz){waypoint=clearWalkLine(w,p.x,p.z,x,z)?{x,z}:center(to.tx,to.tz)}
    else return {x:p.x,z:p.z}
  }
  const dx=waypoint.x-p.x,dz=waypoint.z-p.z,distance=Math.hypot(dx,dz)
  if(distance<.001)return {x:p.x,z:p.z}
  const move=Math.min(distance,speed*dt)/distance
  return slide(w,p.x,p.z,dx*move,dz*move,.38)
}

function held(w: World) {
  const s = new Set(w.keys)
  for (const k of w.qa) s.add(k)
  return s
}

function wishFrom(keys: Set<string>, joyX = 0, joyY = 0) {
  let ix = joyX
  let iy = joyY
  if (keys.has("KeyD") || keys.has("ArrowRight")) ix += 1
  if (keys.has("KeyA") || keys.has("KeyQ") || keys.has("ArrowLeft")) ix -= 1
  if (keys.has("KeyW") || keys.has("KeyZ") || keys.has("ArrowUp")) iy += 1
  if (keys.has("KeyS") || keys.has("ArrowDown")) iy -= 1
  let x = RIGHT.x * ix + UP.x * iy
  let z = RIGHT.z * ix + UP.z * iy
  const m = Math.hypot(x, z)
  if (m > 1) {
    x /= m
    z /= m
  }
  return { x, z, mag: Math.min(1, m) }
}

function faceToward(facing: number, dx: number, dz: number, dt: number) {
  if (dx * dx + dz * dz < 1e-6) return facing
  const desired = Math.atan2(-dx, -dz)
  // Constant-time wrap: even a legacy save with an enormous finite angle cannot hang.
  const normalized=Math.atan2(Math.sin(facing),Math.cos(facing))
  const d=Math.atan2(Math.sin(desired-normalized),Math.cos(desired-normalized))
  const next=normalized+clamp(d,-10*dt,10*dt)
  return Math.atan2(Math.sin(next),Math.cos(next))
}

function reveal(w: World) {
  const p = tileAt(w.player.x, w.player.z)
  const R = 7
  for (let z = p.tz - R; z <= p.tz + R; z++) {
    for (let x = p.tx - R; x <= p.tx + R; x++) {
      if (x < 0 || z < 0 || x >= w.mapW || z >= w.mapH) continue
      if ((x - p.tx) ** 2 + (z - p.tz) ** 2 <= R * R) w.revealed[z * w.mapW + x] = 1
    }
  }
}

function rankMult(rank: Actor["rank"]) {
  if (rank === "boss") return 25
  if (rank === "guardian") return 6
  if (rank === "elite") return 3
  return 1
}

function killActor(w: World, a: Actor) {
  if (a.dead) return
  a.dead = true
  a.hp = 0
  mote(w, a.x, a.z, a.color, 10)
  if (a.summoned) return
  const rewardKey=w.challengeTier+":"+a.id
  if(w.rewardedEnemies.includes(rewardKey)){finishObjective(w,a,false);return}
  w.rewardedEnemies.push(rewardKey)
  w.metrics.kills++
  w.bestiary[a.enemyId]=(w.bestiary[a.enemyId]??0)+1
  if(w.floorContract&&!w.floorContract.kills.includes(a.id))w.floorContract.kills.push(a.id)
  if (a.rank === "guardian") w.metrics.guardians++
  if (a.rank === "boss") w.metrics.bosses++
  if(w.campaignLength===10&&(a.rank==="guardian"||a.rank==="boss")){const key=w.challengeTier+":"+w.floorIndex;if(!w.rewardedObjectives.includes(key)){w.rewardedObjectives.push(key);w.essence+=a.rank==="boss"?3:1}}
  const d = derive(w)
  const xp = Math.floor((6 + 4 * a.mlvl) * rankMult(a.rank))
  gainXp(w, xp)
  if (hasRank(w, "ashen_second_wind")) {
    const heal = d.maxHp * 0.08
    w.player.hp = Math.min(d.maxHp, w.player.hp + heal)
    floatText(w, w.player.x, w.player.z, `+${Math.round(heal)}`, "#8f2d2d")
  }
  const dropIndex = w.dropN++
  const lootRng = makeRng(fnv1a32(`${w.seed}:${w.floorIndex}:${dropIndex}:${a.id}`))
  const gold = Math.round(a.mlvl * lootRng.int(2, 5) * (w.mutator === "tithe" ? 1.4 : 1) * (w.vow ? VOW_RULE.gold : 1))
  w.drops.push({ id: `g${dropIndex}`, x: a.x, z: a.z, item: null, gold })
  const rolls = a.rank === "boss" ? 5 : a.rank === "guardian" ? 3 : a.rank === "elite" ? 2 : 1
  const mf = clamp(d.mf + (w.mutator === "blood_moon" ? 20 : 0) + (w.vow ? VOW_RULE.magicFind : 0)+w.challengeTier*NATIVE_ENDGAME.magicFindPerTier, 0, 150)
  for (let i = 0; i < rolls; i++) {
    const pItem = clamp((a.rank === "normal" ? 0.08 : a.rank === "elite" ? 0.45 : a.rank === "guardian" ? 0.8 : 1) * (1 + mf / 100), 0, 0.85)
    const milestone = a.rank === "guardian" && i === 0
    if (!milestone && !lootRng.chance(pItem)) continue
    const rolled = rollRarity(lootRng, a.rank, mf)
    const rarity = milestone && (rolled === "normal" || rolled === "magic") ? "rare" : rolled
    const preferred = milestone ? [CLASSES[w.classId].weapon] : undefined
    const item = rollItem(lootRng, a.mlvl, rarity, null, preferred)
    w.drops.push({ id: item.iid, ...safeLootPoint(w,a.x+(i-1)*.3,a.z+.2,a), item, gold: 0 })
  }
  if (lootRng.chance(a.rank === "elite" || a.rank === "guardian" ? 0.35 : 0.12)) {
    const pot = rollItem(lootRng, 1, "normal")
    pot.baseId = lootRng.chance(0.5) ? "potion_hp" : "potion_mana"
    pot.rarity = "normal"
    pot.affixes = []
    w.drops.push({ id: pot.iid, ...safeLootPoint(w,a.x,a.z+.4,a), item: pot, gold: 0 })
  }
  if (a.affix === "molten") {
    w.packets.push({
      t: 0,
      delay: 0.45,
      applied: false,
      persistAfterDeath: true,
      x: a.x,
      z: a.z,
      dirx: 1,
      dirz: 0,
      shape: "circle",
      radius: 2.2,
      length: 0,
      width: 0,
      dmg: 12,
      type: "fire",
      from: a.id,
    })
  }
  finishObjective(w,a,true)
}
function finishObjective(w:World,a:Actor,rewarded:boolean){
  if (a.rank === "boss" || (a.rank === "guardian" && !w.actors.some((o) => !o.dead && (o.rank === "boss" || o.rank === "guardian") && o.id !== a.id))) {
    w.objectiveDead = !w.actors.some((o) => !o.dead && (o.rank === "boss" || o.rank === "guardian"))
  }
  if (a.rank === "boss") {
    w.questDone = true
    w.locked = false
    w.packets = w.packets.filter(pk => pk.from !== a.id)
    w.traps = []
    if(rewarded&&!w.chests.some(c=>c.kind==="boss"))w.chests.push({ x: a.x, z: a.z, opened: false, kind: "boss" })
    say(w, rewarded?"La cloche se tait. Un coffre reste au centre.":"La cloche se tait. Le legs a déjà été attribué.")
    for (const o of w.actors) if (o.summoned) {o.dead=true;o.hp=0}
    w.projs=w.projs.filter(pr=>pr.friendly)
  } else if (w.objectiveDead && !w.town) {
    say(w, "Le gardien tombe. Les escaliers cèdent.")
  }
}

function gainXp(w: World, amount: number) {
  if (w.player.level >= 30) return
  w.player.xp += amount
  let gained = 0
  while (w.player.level < 30 && w.player.xp >= xpToNext(w.player.level)) {
    w.player.xp -= xpToNext(w.player.level)
    w.player.level++
    w.player.unspent += 5
    w.player.skillPoints += 1
    gained++
  }
  if (w.player.level >= 30) w.player.xp = 0
  if (gained) {
    const d = derive(w)
    w.player.hp = d.maxHp
    w.player.mana = d.maxMana
    w.player.stamina = 100
    w.levelPulse = 1.2
    w.overlay = "level"
    say(w, `Niveau ${w.player.level}. ${gained > 1 ? gained + " paliers." : "Cinq points, et un savoir."}`)
  }
}

function hasRank(w: World, id: string) {
  return (w.player.ranks[id] ?? 0) > 0
}

function applyDamage(
  w: World,
  opts: {
    x: number
    z: number
    amount: number
    type: DamageType
    toPlayer: boolean
    actor?: Actor
    canMiss: boolean
    canCrit: boolean
    zone: boolean
    skillId?: string
    backstab?: boolean
    dot?: boolean
  },
) {
  const d = derive(w)
  if (opts.toPlayer) {
    if (w.mode !== "play" || w.player.iframes > 0) return false
    const b = buffMod(w.player.statuses)
    let raw = opts.amount * (w.vow && !w.town ? VOW_RULE.damage : 1)
    if (opts.canMiss) {
      const ar = 20 + w.floorIndex * 6
      if (w.rng.next() > hitChance(ar, d.defense)) {
        floatText(w, w.player.x, w.player.z, "raté", "#9a9086")
        return false
      }
    }
    raw *= 1 + takenOf(w.player.statuses)
    const taken = mitigate(raw, opts.type, opts.dot ? 0 : d.armor + b.armor, d.res[opts.type] ?? 0)
    w.metrics.damageTaken += Math.min(Math.max(0,w.player.hp),taken)
    w.player.hp -= taken
    w.player.hurt = 0.12
    floatText(w, w.player.x, w.player.z, `${Math.round(taken)}`, opts.type === "fire" ? "#e07a3d" : "#efe6d6")
    if (opts.type === "physical" && d.thorns > 0 && opts.actor && !opts.zone) {
      opts.actor.hp -= d.thorns
      if (opts.actor.hp <= 0) killActor(w, opts.actor)
    }
    if (hasRank(w, "ashen_riposte") && opts.type === "physical" && !opts.zone && opts.actor && w.rng.chance(0.2)) {
      const back = taken * 0.5
      opts.actor.hp -= back
      floatText(w, opts.actor.x, opts.actor.z, `${Math.round(back)}`, "#d4a017")
      if (opts.actor.hp <= 0) killActor(w, opts.actor)
    }
    if (w.player.hp <= 0) {
      w.player.hp = 0
      w.metrics.deaths++
      w.deathCause = opts.actor?.name ?? (opts.dot ? "Blessure persistante" : "Piège ou zone dangereuse")
      w.mode = "dead"
      w.overlay = "none"
      say(w, "Le caveau te reprend. L’étage, pas ton sac.")
    }
    return true
  }
  const a = opts.actor
  if (!a || a.dead) return false
  let raw = opts.amount + (d.flat[opts.type] ?? 0)
  if (opts.type === "physical") raw += Math.max(0, (d.str - 10) * 0.25)
  if (opts.type !== "physical") raw += Math.max(0, (d.int - 10) * 0.3)
  if (opts.type === "fire") raw *= 1 + d.firePct
  raw *= 1 + w.player.statuses.reduce((sum, st) => sum + ((st.id === "iron"||st.id==="bloodshrine") && opts.type !== "physical" ? 0 : st.dmg), 0)
  if (opts.backstab) raw *= 1.6
  if (opts.skillId && SKILL_MAP[opts.skillId]?.execute && a.hp / a.maxHp < 0.3) raw *= 1.8
  raw*=specializationMultiplier(w,opts.type,opts.skillId,opts.zone)
  if (opts.skillId === "lector_erase" && actorStatus(a).some((s) => s.id === "mark")) raw += 20
  if (w.player.shred && opts.type === "physical") {
    raw *= 1.15
  }
  if (opts.canMiss && !opts.zone) {
    if (w.rng.next() > hitChance(d.ar, a.defense)) {
      floatText(w, a.x, a.z, "raté", "#9a9086")
      return false
    }
  }
  if (opts.amount <= 0) return true
  if (w.player.shred && opts.type === "physical") w.player.shred = false
  let crit = false
  if (opts.canCrit && w.rng.chance(d.crit)) {
    raw *= 1.5
    crit = true
  }
  let resist = a.resist
  if (opts.type === "fire" || opts.type === "cold" || opts.type === "poison") resist = a.resist
  const taken = mitigate(raw, opts.type, opts.type === "physical" ? a.armor + buffMod(aStatuses(a)).armor : 0, opts.type === "physical" ? 0 : resist)
  const extra = taken * takenOf(aStatuses(a))
  a.hp -= taken + extra
  a.hurt = 0.1
  a.aggro = true
  floatText(w, a.x, a.z, `${Math.round(taken + extra)}`, crit ? "#ff7a18" : opts.type === "fire" ? "#e07a3d" : "#efe6d6")
  mote(w, a.x, a.z, crit ? "#ff7a18" : "#efe6d6", crit ? 8 : 4)
  if ((crit || a.rank !== "normal") && w.useHitstop) w.hitstop = Math.max(w.hitstop, 0.04)
  if (!w.reduceMotion && (crit || a.rank !== "normal")) w.shake = Math.max(w.shake, 0.08)
  if (d.uniques.includes("ashen_bell") && !opts.skillId) {
    w.player.bell++
    if (w.player.bell % 4 === 0) {
      for (const o of w.actors) {
        if (o.dead || o.id === a.id) continue
        if (inCircle(w.player.x, w.player.z, o.x, o.z, 2.4)) {
          o.hp -= mitigate(taken * 0.6, "physical", o.armor, 0)
          if (o.hp <= 0) killActor(w, o)
        }
      }
      say(w, "La cloche répond.")
    }
  }
  if (d.uniques.includes("hem_thread") && (!opts.skillId || opts.skillId === "night_cut") && behindTarget(a.x, a.z, a.facing, w.player.x, w.player.z)) {
    addStatus(actorStatus(a), {
      id: "bleed",
      left: 3,
      tick: 0.5,
      tickAcc: 0,
      dps: 4,
      type: "physical",
      slow: 0,
      taken: 0,
      armor: 0,
      dmg: 0,
      as: 0,
      move: 0,
      stun: 0,
      fear: 0,
    })
  }
  if (a.hp <= 0) killActor(w, a)
  return true
}

const statusBag = new WeakMap<Actor, StatusInst[]>()
function actorStatus(a: Actor) {
  let s = statusBag.get(a)
  if (!s) {
    s = []
    statusBag.set(a, s)
  }
  return s
}
function aStatuses(a: Actor) {
  return statusBag.get(a) ?? []
}

function tickStatuses(w: World, dt: number, list: StatusInst[], x: number, z: number, onDmg: (n: number, type: DamageType) => void) {
  for (const s of list) {
    if(!Number.isFinite(s.tick)||s.tick<0.05||!Number.isFinite(s.tickAcc)){s.left=0;continue}
    const active = Math.max(0, Math.min(dt, s.left))
    s.left -= dt
    if (s.dps > 0 && s.tick > 0) {
      s.tickAcc += active
      let ticks=0
      while (s.tickAcc >= s.tick && ticks++<32) {
        s.tickAcc -= s.tick
        onDmg(s.dps * s.tick, s.type)
      }
    }
  }
  for (let i = list.length - 1; i >= 0; i--) if (list[i]!.left <= 0) list.splice(i, 1)
  void x
  void z
}

function playerAim(w: World) {
  const dx = w.aimX - w.player.x
  const dz = w.aimZ - w.player.z
  if (dx * dx + dz * dz < 0.04) return w.player.facing
  return Math.atan2(-dx, -dz)
}

function weaponOk(skill: SkillDef, d: Derived) {
  if (!skill.tags.length) return true
  return skill.tags.some((t) => d.tags.includes(t))
}

export function requestSkill(w: World, slot: "primary" | "secondary") {
  if (w.mode !== "play" || w.overlay !== "none" || w.town) return
  w.skillBuffer = {slot,left:FEEL.skillBuffer}
}

export function castSkill(w: World, slot: "primary" | "secondary" | "basic") {
  if (w.mode !== "play" || w.overlay !== "none") return
  if (w.town) return
  const d = derive(w)
  const p = w.player
  if (w.dodgeRecovery > 0 || p.dodgeT > 0) return
  if (slot === "basic") {
    if (p.swing) return
    const aps = clamp(d.aps * (1 + buffMod(p.statuses).as), 0.4, 3)
    const target = w.actors.find(a => a.id === w.targetId && !a.dead)
    const aim = target ? Math.atan2(p.x - target.x, p.z - target.z) : playerAim(w)
    p.swing = { t: 0, dur: 1 / aps, hit: false, skillId: null, aim }
    p.lunge = 1
    p.stealth = 0
    return
  }
  const id = p.bar[slot]
  if (!id) return
  const skill = SKILL_MAP[id]
  if (!skill || skill.passive) return
  if ((p.cds[id] ?? 0) > 0 || p.swing) return
  if (!weaponOk(skill, d)) {
    say(w, "Cette arme ne porte pas ce geste.")
    return
  }
  const rank = p.ranks[id] ?? 0
  if (rank <= 0) return
  if (skill.delivery === "projectile" && w.projs.length + skill.count > 32) return
  if (skill.delivery === "zone" && w.zones.length>=24)return
  if (p.mana < skill.mana || p.stamina < skill.stamina) {
    say(w, p.mana < skill.mana ? "Pas assez de voix." : "Plus de souffle.")
    return
  }
  if (skill.consumePotion) {
    const i = p.potions.findIndex(Boolean)
    if (i < 0) {
      say(w, "Rien à distiller.")
      return
    }
    const kind = p.potions[i]!
    p.potions[i] = null
    w.metrics.potions++
    if (kind === "hp") p.hp = Math.min(d.maxHp, p.hp + 90)
    else p.mana = Math.min(d.maxMana, p.mana + 60)
    p.cds[id] = skill.cooldown * (1 - 0.04 * (rank - 1))
    say(w, "La fiole brûle deux fois.")
    return
  }
  p.mana -= skill.mana
  p.stamina -= skill.stamina
  if (skill.stamina > 0) p.stamPause = 0.35
  p.cds[id] = skill.cooldown * (1 - 0.04 * (rank - 1))
  p.stealth = 0
  p.lunge = 1
  if (skill.stealth) {
    p.stealth = skill.stealth
    say(w, "Tu n’es plus un nom.")
    return
  }
  if (skill.delivery === "self" && skill.buff) {
    if (skill.id === "ashen_break") p.shred = true
    else {
      const st = statusOf(skill.buff, "physical", rank)
      st.left = (skill.id === "ashen_posture" ? 8 : 6) + rank - 1
      st.dps = 0
      addStatus(p.statuses, st)
    }
    return
  }
  const aim = playerAim(w)
  p.facing = aim
  if (skill.delivery === "arc" || skill.delivery === "dash") {
    if (skill.delivery === "dash") {
      const dx = -Math.sin(aim)
      const dz = -Math.cos(aim)
      const dist = skill.range
      const moved = slide(w, p.x, p.z, dx * dist, dz * dist, 0.4)
      p.x = moved.x
      p.z = moved.z
    }
    strikeArc(w, skill, aim, rank)
    return
  }
  if (skill.delivery === "nova") {
    for (const a of w.actors) {
      if (a.dead) continue
      if (!inCircle(p.x, p.z, a.x, a.z, skill.radius)) continue
      hitActorWithSkill(w, a, skill, rank, false)
    }
    return
  }
  if (skill.delivery === "projectile") {
    const n = skill.count
    const spread = (skill.spread * Math.PI) / 180
    for (let i = 0; i < n; i++) {
      const ang = aim + (n === 1 ? 0 : (i - (n - 1) / 2) * spread)
      const dx = -Math.sin(ang)
      const dz = -Math.cos(ang)
      const spd = skill.speed
      w.projs.push({
        x: p.x + dx * 0.4,
        z: p.z + dz * 0.4,
        vx: dx * spd,
        vz: dz * spd,
        life: skill.lifetime,
        dmg: rollFlat(w, skill, rank) + ((d.dmin + d.dmax) / 2) * skill.weaponScale * (1 + 0.12 * (rank - 1)),
        type: skill.flat?.type ?? "physical",
        pierce: skill.pierce + (d.uniques.includes("unwritten_page") && skill.id === "lector_bolt" ? 1 : 0),
        hits: [],
        from: "player",
        skillId: skill.id,
        status: skill.status,
        split: d.uniques.includes("unwritten_page") && skill.id === "lector_bolt",
        friendly: true,
      })
    }
    return
  }
  if (skill.delivery === "zone") {
    const dx = w.aimX - p.x
    const dz = w.aimZ - p.z
    const mag = Math.hypot(dx, dz) || 1
    const dist = Math.min(skill.range, mag)
    w.zones.push({
      x: p.x + (dx / mag) * dist,
      z: p.z + (dz / mag) * dist,
      r: skill.radius,
      life: skill.lifetime + skill.delay,
      age: 0,
      tick: skill.tick,
      acc: skill.tick,
      delay: skill.delay,
      dmg: rollFlat(w, skill, rank),
      type: skill.flat?.type ?? "fire",
      from: "player",
      skillId:skill.id,rank,
      status: skill.status,
      pull: skill.pull,
      pulled: false,
    })
  }
}

function rollFlat(w: World, skill: SkillDef, rank: number) {
  if (!skill.flat) return 0
  const base = skill.flat.min + w.rng.next() * (skill.flat.max - skill.flat.min)
  return base * (1 + 0.15 * (rank - 1))
}

function strikeArc(w: World, skill: SkillDef, aim: number, rank: number) {
  const d = derive(w)
  const scale = skill.weaponScale * (1 + 0.12 * (rank - 1))
  const isolated =
    skill.isolated &&
    w.actors.filter((a) => !a.dead && inCircle(w.player.x, w.player.z, a.x, a.z, 4)).length <= 1
  const hits = isolated ? 3 : 1
  for (const a of w.actors) {
    if (a.dead) continue
    if (!inArc(w.player.x, w.player.z, aim, a.x, a.z, skill.range, skill.arc)||!lineOfSight(w.tiles,w.mapW,w.mapH,tileAt(w.player.x,w.player.z),tileAt(a.x,a.z))) continue
    for (let i = 0; i < hits; i++) {
      const back = skill.backstab && behindTarget(a.x, a.z, a.facing, w.player.x, w.player.z)
      const amount = ((d.dmin + d.dmax) / 2) * (isolated ? scale * 0.4 : scale)
      const hit = applyDamage(w, {
        x: a.x,
        z: a.z,
        amount,
        type: "physical",
        toPlayer: false,
        actor: a,
        canMiss: true,
        canCrit: true,
        zone: false,
        skillId: skill.id,
        backstab: back,
      })
      if (hit && skill.status && !a.dead) addStatus(actorStatus(a), statusOf(skill.status, "physical", rank))
    }
  }
}

function hitActorWithSkill(w: World, a: Actor, skill: SkillDef, rank: number, zone: boolean) {
  const amount = rollFlat(w, skill, rank)
  const type = skill.flat?.type ?? "physical"
  const hit = applyDamage(w, {
    x: a.x,
    z: a.z,
    amount,
    type,
    toPlayer: false,
    actor: a,
    canMiss: !zone,
    canCrit: !zone,
    zone,
    skillId: skill.id,
  })
  if (!hit) return
  if (skill.status && !a.dead) addStatus(actorStatus(a), statusOf(skill.status, type, rank))
  if (skill.status?.stun) a.recover = Math.max(a.recover, skill.status.stun)
  if (skill.status?.fear) a.leash = -1
}

function basicHit(w: World) {
  const d = derive(w)
  const aim = w.player.swing?.aim ?? w.player.facing
  let anyHit = false
  let rearHit = false
  for (const a of w.actors) {
    if (a.dead) continue
    if (!inArc(w.player.x, w.player.z, aim, a.x, a.z, d.range + 0.3, 50)||!lineOfSight(w.tiles,w.mapW,w.mapH,tileAt(w.player.x,w.player.z),tileAt(a.x,a.z))) continue
    const rear = behindTarget(a.x, a.z, a.facing, w.player.x, w.player.z)
    const amount = (d.dmin + w.rng.next() * (d.dmax - d.dmin)) * (w.classId === "nightwire" && rear ? 1.2 : 1)
    const hit = applyDamage(w, {
      x: a.x,
      z: a.z,
      amount,
      type: "physical",
      toPlayer: false,
      actor: a,
      canMiss: true,
      canCrit: true,
      zone: false,
    })
    if (hit) { anyHit = true; rearHit ||= rear }
  }
  const reward = basicReward(w.classId, anyHit, rearHit)
  w.player.stamina = Math.min(100, w.player.stamina + reward.stamina)
  w.player.mana = Math.min(d.maxMana, w.player.mana + reward.mana)
}

function dodge(w: World) {
  const p = w.player
  if (w.dodgeRecovery > 0 || p.dodgeT > 0 || p.stamina < FEEL.dodgeCost || w.overlay !== "none") return
  const keys = held(w)
  let wish = wishFrom(keys, w.joyX, w.joyY)
  if (wish.mag < 0.1) {
    wish = { x: -Math.sin(playerAim(w)), z: -Math.cos(playerAim(w)), mag: 1 }
  }
  const m = Math.hypot(wish.x, wish.z) || 1
  p.dodgeX = wish.x / m
  p.dodgeZ = wish.z / m
  p.dodgeT = FEEL.dodgeDuration
  w.dodgeRecovery = FEEL.dodgeRecovery
  if (!w.town) w.metrics.dodges++
  p.iframes = FEEL.immunity
  p.stamina -= FEEL.dodgeCost
  p.stamPause = 0.35
  p.swing = null
}

export function usePotion(w: World, index: 0 | 1) {
  const p = w.player
  if (w.mode !== "play" || w.overlay !== "none" || p.potionCd > 0) return
  const kind = p.potions[index]
  if (!kind) return
  const d = derive(w)
  if (kind === "hp") p.hp = Math.min(d.maxHp, p.hp + 45)
  else p.mana = Math.min(d.maxMana, p.mana + 30)
  p.potions[index] = null
  w.metrics.potions++
  p.potionCd = 0.45
  floatText(w, p.x, p.z, kind === "hp" ? "+45" : "+30", kind === "hp" ? "#8f2d2d" : "#7eb6c9")
}

function nearestEnemy(w: World, x: number, z: number) {
  let best: Actor | null = null
  let bd = 1.1
  for (const a of w.actors) {
    if (a.dead) continue
    const d = Math.hypot(a.x - x, a.z - z)
    if (d < bd) {
      bd = d
      best = a
    }
  }
  return best
}

export function interact(w: World) {
  if (w.mode !== "play" || w.overlay !== "none") return
  const p = w.player
  const near = (x: number, z: number, r = 1.7) => Math.hypot(p.x - x, p.z - z) < r
  if (w.town) {
    if (near(w.sexton.x, w.sexton.z)) {
      w.bark = w.rng.pick(BARKS)
      w.overlay = "talk"
      return
    }
    if (near(w.well.x, w.well.z)) {
      const d = derive(w)
      p.hp = d.maxHp
      p.mana = d.maxMana
      say(w, "L’eau est noire et propre quand même.")
      return
    }
    if (near(w.townStash.x, w.townStash.z)) {
      w.overlay = "stash"
      return
    }
    if (near(w.townGate.x, w.townGate.z)) {
      if (nextDescent(w)) w.overlay = "descent"
      else say(w, "La cloche est brisée. Une nouvelle graine attend au menu.")
      return
    }
    return
  }
  for (const drop of w.drops) {
    if (near(drop.x, drop.z, 1.3)&&canTakeDrop(w,drop)) {
      takeDrop(w, drop)
      return
    }
  }
  for (const c of w.chests) {
    if (!c.opened && near(c.x, c.z)) {
      openChest(w, c)
      return
    }
  }
  if (w.objectiveDead && near(w.stairs.x, w.stairs.z, 1.6)) {
    if (w.floorIndex >= (w.challengeTier>0?8:w.campaignLength)) {
      if(!w.exitWarning&&(w.chests.some(c=>c.kind==="boss"&&!c.opened) || w.drops.some(d=>d.item?.rarity==="legendary"))) {w.exitWarning=true;say(w,"Un legs légendaire attend. Appuie de nouveau sur F pour partir sans lui.");return}
      finishCampaign(w)
      return
    }
    w.overlay = "descent"
    return
  }
  if (w.objectiveDead && near(w.gate.x, w.gate.z, 1.6)) {
    if(w.floorIndex===(w.challengeTier>0?8:w.campaignLength)){if(!w.exitWarning&&(w.chests.some(c=>c.kind==="boss"&&!c.opened)||w.drops.some(d=>d.item?.rarity==="legendary"))){w.exitWarning=true;say(w,"Un legs légendaire attend. Appuie de nouveau sur F pour partir sans lui.");return}finishCampaign(w);return}
    claimContract(w)
    w.cleared[w.floorIndex] = true
    enterTown(w)
    return
  }
  const inscription=w.loreNodes.find(l=>near(l.x,l.z,1.4)&&!w.loreSeen.includes(l.id))
  if(inscription&&LORE_MAP[inscription.id]){w.loreSeen.push(inscription.id);w.currentLore=inscription.id;w.overlay="lore";return}
  if (w.cracked && w.cracked.hp > 0) {
    const c = tileWorld(w.cracked.tx, w.cracked.tz)
    if (near(c.x, c.z, 1.8)) {
      w.cracked.hp--
      if (w.cracked.hp <= 0) {
        w.tiles[w.cracked.tz * w.mapW + w.cracked.tx] = 1
        if (w.secret) w.chests.push({ x: w.secret.x, z: w.secret.z, opened: false, kind: "treasure" })
        say(w, "La pierre cède. Quelque chose attend derrière.")
      } else say(w, `La fissure tient encore (${w.cracked.hp}).`)
      return
    }
  }
  if (w.shrine && !w.shrine.used && near(w.shrine.x, w.shrine.z)) {
    w.overlay = "shrine"
    return
  }

}

function canTakeDrop(w:World,drop:Drop):boolean{
  if(drop.gold>0)return true
  if(!drop.item)return false
  return drop.item.baseId.startsWith("potion_")?w.player.potions.includes(null):w.player.inv.includes(null)
}
function takeDrop(w: World, drop: Drop) {
  if (drop.gold) {
    w.gold += drop.gold
    w.metrics.goldCollected += drop.gold
    floatText(w, drop.x, drop.z, `+${drop.gold} or`, "#d4a017")
    drop.gold = 0
    if (!drop.item) {
      w.drops = w.drops.filter((d) => d !== drop)
      return
    }
  }
  if (!drop.item) return
  if (drop.item.baseId === "potion_hp" || drop.item.baseId === "potion_mana") {
    const kind = drop.item.baseId === "potion_hp" ? "hp" : "mana"
    const slot = w.player.potions.findIndex((p) => !p)
    if (slot < 0) {
      say(w, "La ceinture est pleine.")
      return
    }
    w.player.potions[slot as 0 | 1] = kind
    w.drops = w.drops.filter((d) => d !== drop)
    return
  }
  const slot = w.player.inv.findIndex((i) => !i)
  if (slot < 0) {
    say(w, "Le sac refuse un objet de plus.")
    return
  }
  w.player.inv[slot] = drop.item
  w.drops = w.drops.filter((d) => d !== drop)
  const base = BASE_MAP[drop.item.baseId]
  say(w, base ? `Tu prends : ${base.name}.` : "Tu prends un objet.")
}

function openChest(w: World, chest: { opened: boolean; kind: "treasure" | "boss"; x: number; z: number }) {
  chest.opened = true
  const mf = Math.min(150,derive(w).mf+(w.vow?VOW_RULE.magicFind:0))
  const ilvl = w.floorIndex + 2
  if (chest.kind === "boss") {
    const u = w.rng.chance(0.65) ? UNIQUE_GUIDANCE[w.classId] : w.rng.pick(["ashen_bell", "unwritten_page", "hem_thread"] as const)
    const item = rollItem(w.rng, ilvl, "legendary", u)
    w.drops.push({ id: item.iid, x: chest.x, z: chest.z, item, gold: 40 })
    say(w, "Le coffre a un nom propre.")
    return
  }
  const item = rollItem(w.rng, ilvl, rollRarity(w.rng, "guardian", mf))
  w.drops.push({ id: item.iid, ...safeLootPoint(w,chest.x,chest.z+.3,chest), item, gold: 15 })
  say(w, "Un coffre de côté. Pas un miracle, une chance.")
}

export function shrineChoice(w: World, accept: boolean) {
  w.overlay = "none"
  if (!accept || !w.shrine || w.shrine.used) return
  const p = w.player
  const d = derive(w)
  const id = w.shrine.id
  if (id === "blood") {
    p.hp = Math.max(1, p.hp * 0.8)
    addStatus(p.statuses, {
      id: "bloodshrine",
      left: 60,
      tick: 1,
      tickAcc: 0,
      dps: 0,
      type: "physical",
      slow: 0,
      taken: 0,
      armor: 0,
      dmg: 0.25,
      as: 0,
      move: 0,
      stun: 0,
      fear: 0,
    })
  } else if (id === "ash") {
    const sacrifices = p.inv.map((it, i) => it?.rarity === "magic" ? i : -1).filter(i => i >= 0)
    const candidates = Object.values(p.equip).filter((it): it is Item => !!it && it.rarity === "normal" && !it.uniqueId)
    if (!sacrifices.length || !candidates.length) {
      say(w, "Il faut un objet magique à sacrifier et un objet commun équipé.")
      return
    }
    const mag = w.rng.pick(sacrifices)
    const eq = w.rng.pick(candidates)
    const rolled = rollItem(w.rng, eq.ilvl, "magic")
    if (!rolled.affixes.length) return
    p.inv[mag] = null
    eq.rarity = "magic"
    eq.affixes = rolled.affixes.slice(0, 1)
  } else if (id === "thirst") {
    if (p.mana < 30) {
      say(w, "Tu n’as pas trente de souffle à donner.")
      return
    }
    p.mana -= 30
    p.hp = d.maxHp
  } else if (id === "name") {
    addStatus(p.statuses, {
      id: "nameslow",
      left: 45,
      tick: 1,
      tickAcc: 0,
      dps: 0,
      type: "physical",
      slow: 0,
      taken: 0,
      armor: 0,
      dmg: 0,
      as: 0,
      move: -0.1,
      stun: 0,
      fear: 0,
    })
    w.revealed.fill(1)
  }
  w.shrine.used = true
  say(w, "Le sanctuaire se tait.")
}

export function buyPotion(w: World, kind: "hp" | "mana") {
  if (w.gold < 20) {
    say(w, "Vingt pièces. Tu ne les as pas.")
    return
  }
  const slot = w.player.potions.findIndex((p) => !p)
  if (slot < 0) {
    say(w, "La ceinture est pleine.")
    return
  }
  w.gold -= 20
  w.player.potions[slot as 0 | 1] = kind
}

export function healTown(w: World) {
  const d = derive(w)
  w.player.hp = d.maxHp
  w.player.mana = d.maxMana
  w.player.stamina = 100
  say(w, "Le Sexton te remet d’aplomb sans commentaire.")
}

export function spendAttr(w: World, key: keyof Player["attrs"]) {
  if (w.player.unspent <= 0) return
  w.player.unspent--
  w.player.attrs[key]++
  const d = derive(w)
  w.player.hp = Math.min(d.maxHp, w.player.hp)
  w.player.mana = Math.min(d.maxMana, w.player.mana)
}

export function spendSkill(w: World, id: string) {
  const sk = SKILL_MAP[id]
  if (!sk || sk.classId !== w.classId) return
  if (w.player.skillPoints <= 0) return
  const rank = w.player.ranks[id] ?? 0
  if (w.player.level < skillUnlockLevel(sk) || rank >= maxSkillRank(sk)) return
  w.player.skillPoints--
  w.player.ranks[id] = rank + 1
}

export function setBar(w: World, id: string, slot: "primary" | "secondary") {
  const sk = SKILL_MAP[id]
  if (!sk || sk.passive || sk.classId !== w.classId) return
  if ((w.player.ranks[id] ?? 0) <= 0) return
  w.player.bar[slot] = id
}

export function equipItem(w: World, from: "inv" | "stash", index: number) {
  const list = from === "inv" ? w.player.inv : w.player.stash
  const it = list[index]
  if (!it || it.baseId.startsWith("potion")) return
  const base = BASE_MAP[it.baseId]
  if (!base) return
  let slot = base.slot as keyof Equip
  if (slot === "ring" && w.player.equip.ring && !w.player.equip.ring2) slot = "ring2"
  const prev = w.player.equip[slot]
  w.player.equip[slot] = it
  list[index] = prev
}

export function unequip(w: World, slot: keyof Equip) {
  const it = w.player.equip[slot]
  if (!it) return
  const i = w.player.inv.findIndex((x) => !x)
  if (i < 0) {
    say(w, "Plus de place pour l’ôter.")
    return
  }
  w.player.inv[i] = it
  w.player.equip[slot] = null
}

export function sellItem(w: World, index: number) {
  if (!w.town) return
  const it = w.player.inv[index]
  if (!it || it.rarity === "legendary") return
  w.gold += sellValue(it.rarity, it.ilvl)
  w.player.inv[index] = null
}

export function transferGold(w: World, amount: number, deposit: boolean) {
  if(!w.town || !Number.isSafeInteger(amount) || amount<=0)return false
  const available=deposit?w.gold:w.stashGold
  if(amount>available)return false
  w.gold+=deposit?-amount:amount
  w.stashGold+=deposit?amount:-amount
  return true
}
export function resetSkills(w: World) {
  if(!w.town)return false
  const cost=w.player.level<=4?0:30*w.player.level
  if(w.gold<cost)return false
  const c=CLASSES[w.classId]
  w.gold-=cost
  w.player.ranks={[c.primary]:1,[c.secondary]:1}
  w.specialization=""
  w.player.bar={primary:c.primary,secondary:c.secondary}
  w.player.skillPoints=Math.max(0,w.player.level-1)
  w.player.cds={}
  w.player.statuses=[]
  return true
}
export function stashMove(w: World, from: "inv" | "stash", index: number) {
  if(!w.town)return
  const src = from === "inv" ? w.player.inv : w.player.stash
  const dst = from === "inv" ? w.player.stash : w.player.inv
  const it = src[index]
  if (!it) return
  const i = dst.findIndex((x) => !x)
  if (i < 0) return
  dst[i] = it
  src[index] = null
}

export function restartFloor(w: World) {
  w.mode = "play"
  w.gold = Math.floor(w.gold * 0.9)
  const idx = w.floorIndex || 1
  const pending=w.town?[]:w.drops;const chests=w.town?[]:w.chests;const shrineUsed=w.shrine?.used??false;const cracked=w.cracked
  enterFloor(w, idx, w.mutator, w.vow)
  w.drops=pending;if(chests.length)w.chests=chests
  if(w.shrine)w.shrine.used=shrineUsed
  if(cracked&&w.cracked){w.cracked.hp=cracked.hp;if(cracked.hp<=0)w.tiles[cracked.tz*w.mapW+cracked.tx]=1}
  say(w, "Même graine. Moins d’or. Les morts ont recommencé.")
}

export function abandon(w: World) {
  if (w.town) return
  w.metrics.retreats++
  w.gold = Math.floor(w.gold * 0.9)
  enterTown(w)
  say(w, "Tu remontes trop tôt. Le Sexton compte tes pièces.")
}

function enemyStep(w: World, a: Actor, dt: number) {
  if (a.dead) return
  a.cd = Math.max(0, a.cd - dt)
  a.hurt = Math.max(0, a.hurt - dt)
  const sts = actorStatus(a)
  tickStatuses(w, dt, sts, a.x, a.z, (n, type) => {
    const dealt = mitigate(n, type, 0, type === "physical" ? 0 : a.resist)
    a.hp -= dealt
    if (a.hp <= 0) killActor(w, a)
  })
  if (a.dead) return
  const fear = sts.some((s) => s.fear > 0 && s.left > 0)
  const stun = sts.some((s) => s.stun > 0 && s.left > 0)
  if (stun && a.rank !== "boss") {
    w.packets = w.packets.filter(pk => pk.from !== a.id || pk.persistAfterDeath)
    return
  }
  const p = w.player
  if (p.stealth > 0 && a.recover <= 0) a.aggro = false
  const dist = Math.hypot(p.x - a.x, p.z - a.z)
  const tileP = tileAt(p.x, p.z)
  const tileA = tileAt(a.x, a.z)
  const see = lineOfSight(w.tiles, w.mapW, w.mapH, tileA, tileP)
  if (!a.aggro && dist < a.aggroR && see && p.stealth <= 0) {
    a.aggro = true
    for (const o of w.actors) {
      if (!o.dead && Math.hypot(o.x - a.x, o.z - a.z) < 4.5) o.aggro = true
    }
  }
  if (a.attack === "boss") {
    if (w.arena && (w.locked || (p.x > w.arena.x && p.z > w.arena.z && p.x < w.arena.x + w.arena.w && p.z < w.arena.z + w.arena.h))) bossStep(w, a, dt, dist)
    return
  }
  if (fear) {
    w.packets = w.packets.filter(pk => pk.from !== a.id || pk.persistAfterDeath)
    const dx = a.x - p.x
    const dz = a.z - p.z
    const m = Math.hypot(dx, dz) || 1
    const mv = slide(w, a.x, a.z, (dx / m) * a.move * dt, (dz / m) * a.move * dt, a.radius * 0.6)
    a.x = mv.x
    a.z = mv.z
    return
  }
  if (a.recover > 0) {
    a.recover -= dt
    return
  }
  if (!a.aggro) return
  const homeD = Math.hypot(a.x - a.homeX, a.z - a.homeZ)
  if (homeD > 10) a.leash += dt
  else a.leash = 0
  if (a.leash > 1.5) {
    a.aggro = false
    a.hp = a.maxHp
    a.x = a.homeX
    a.z = a.homeZ
    a.leash = 0
    return
  }
  const slow = 1 - slowOf(sts)
  const spd = a.move * slow
  if (a.attack === "projectile" && dist < 3) {
    const dx = a.x - p.x
    const dz = a.z - p.z
    const m = Math.hypot(dx, dz) || 1
    const mv = slide(w, a.x, a.z, (dx / m) * spd * dt, (dz / m) * spd * dt, a.radius * 0.5)
    a.x = mv.x
    a.z = mv.z
  } else if (dist > a.range * 0.85) {
    a.pathCd -= dt
    if (a.pathCd <= 0) {
      a.pathCd = 0.45
      const path = astar(w.tiles, w.mapW, w.mapH, tileA, tileP)
      a.path = path.slice(0, 4).map((t) => center(t.tx, t.tz))
    }
    const wp = a.path[0]
    if (wp) {
      const dx = wp.x - a.x
      const dz = wp.z - a.z
      const m = Math.hypot(dx, dz)
      if (m < 0.2) a.path.shift()
      else {
        const mv = slide(w, a.x, a.z, (dx / m) * spd * dt, (dz / m) * spd * dt, a.radius * 0.45)
        a.x = mv.x
        a.z = mv.z
        a.facing = Math.atan2(-(dx / m), -(dz / m))
      }
    }
    if (a.enemyId === "crypt_bat") {
      const tx = -(p.z - a.z)
      const tz = p.x - a.x
      const m = Math.hypot(tx, tz) || 1
      const mv = slide(w, a.x, a.z, (tx / m) * spd * 0.45 * dt, (tz / m) * spd * 0.45 * dt, a.radius * 0.4)
      a.x = mv.x
      a.z = mv.z
    }
  }
  a.facing = faceToward(a.facing, p.x - a.x, p.z - a.z, dt)
  if (dist <= a.range && a.cd <= 0 && see) {
    const active = new Set(w.packets.filter(pk => !pk.applied && !pk.persistAfterDeath).map(pk => pk.from))
    if (active.size >= 8) return
    a.cd = a.telegraph + a.recoverT + 0.35
    a.recover = a.telegraph + a.recoverT
    if (a.attack === "projectile") {
      const dx = p.x - a.x
      const dz = p.z - a.z
      const m = Math.hypot(dx, dz) || 1
      w.packets.push({
        t: 0, delay: a.telegraph, applied: false, launchProjectile: true,
        x: a.x, z: a.z, dirx: dx / m, dirz: dz / m, shape: "line",
        radius: 0, length: a.range, width: 0.5,
        dmg: a.dmg[0] + w.rng.next() * (a.dmg[1] - a.dmg[0]),
        type: a.dmgType, from: a.id,
      })
    } else if (a.attack === "line") {
      const dx = p.x - a.x
      const dz = p.z - a.z
      const m = Math.hypot(dx, dz) || 1
      w.packets.push({
        t: 0,
        delay: a.telegraph,
        applied: false,
        x: a.x,
        z: a.z,
        dirx: dx / m,
        dirz: dz / m,
        shape: "line",
        radius: 0,
        length: 4,
        width: 1.2,
        dmg: a.dmg[0] + w.rng.next() * (a.dmg[1] - a.dmg[0]),
        type: a.dmgType,
        from: a.id,
      })
    } else {
      w.packets.push({
        t: 0,
        delay: a.telegraph,
        applied: false,
        x: a.x,
        z: a.z,
        dirx: 0,
        dirz: 0,
        shape: "circle",
        radius: a.enemyId === "crypt_bat" ? 1.15 : 1.35,
        length: 0,
        width: 0,
        dmg: a.dmg[0] + w.rng.next() * (a.dmg[1] - a.dmg[0]),
        type: a.dmgType,
        from: a.id,
      })
    }
  }
}

function bossStep(w: World, a: Actor, dt: number, dist: number) {
  const p = w.player
  const ratio = a.hp / a.maxHp
  if (ratio < 0.7 && a.phaseSaid < 1) {
    a.phaseSaid = 1
    say(w, "Le sol se souvient.")
  }
  if (ratio < 0.35 && a.phaseSaid < 2) {
    a.phaseSaid = 2
    say(w, "Il dit ton nom.")
    a.move = ENEMIES[a.enemyId]!.move * 1.35
  }
  if (!w.locked && w.arena) {
    const inside =
      p.x > w.arena.x && p.z > w.arena.z && p.x < w.arena.x + w.arena.w && p.z < w.arena.z + w.arena.h
    if (inside) {
      w.locked = true
      say(w, "La porte se ferme. Le sol se souvient.")
    }
  }
  a.facing = faceToward(a.facing, p.x - a.x, p.z - a.z, dt)
  if (dist > 1.6) {
    const dx = p.x - a.x
    const dz = p.z - a.z
    const m = Math.hypot(dx, dz) || 1
    const mv = slide(w, a.x, a.z, (dx / m) * a.move * dt, (dz / m) * a.move * dt, a.radius * 0.5)
    a.x = mv.x
    a.z = mv.z
  }
  a.bellT -= dt
  const extended=a.enemyId!=="mournful_sacristan"
  const bellEvery = extended?(ratio<.35?3.5:4.5):ratio < 0.7 ? 2 : 2.4
  if (a.bellT <= 0) {
    a.bellT = bellEvery
    w.packets.push({
      t: 0,
      delay: 0.55,
      applied: false,
      x: p.x,
      z: p.z,
      dirx: 0,
      dirz: 0,
      shape: "circle",
      radius: 1.6,
      length: 0,
      width: 0,
      dmg: extended?a.dmg[1]:12,
      type: extended?a.dmgType:"physical",
      from: a.id,
    })
  }
  if (a.cd <= 0 && dist < 1.9) {
    a.cd = 1.6
    w.packets.push({
      t: 0,
      delay: 0.4,
      applied: false,
      x: a.x,
      z: a.z,
      dirx: 0,
      dirz: 0,
      shape: "circle",
      radius: 1.5,
      length: 0,
      width: 0,
      dmg: extended?a.dmg[0]+w.rng.next()*(a.dmg[1]-a.dmg[0]):8 + w.rng.next() * 3,
      type: extended?a.dmgType:"physical",
      from: a.id,
    })
  }
  if (ratio < 0.7) {
    a.spikeT -= dt
    if (a.spikeT <= 0 && w.arena) {
      a.spikeT = 5
      for (let i = 0; i < 3; i++) {
        const tx = w.arena.x + 2 + w.rng.next() * (w.arena.w - 4)
        const tz = w.arena.z + 2 + w.rng.next() * (w.arena.h - 4)
        w.packets.push({
          t: 0,
          delay: 0.45,
          applied: false,
          x: tx,
          z: tz,
          dirx: 0,
          dirz: 0,
          shape: "tile",
          radius: 1.3,
          length: 0,
          width: 0,
          dmg: extended?a.dmg[1]:8 + w.floorIndex * 2,
          type: extended?a.dmgType:"physical",
          from: a.id,
        })
      }
    }
  }
  if (ratio < 0.35) {
    a.summonT -= dt
    w.actors=w.actors.filter(o=>!o.summoned||!o.dead)
    const alive = w.actors.filter((o) => o.summoned && !o.dead).length
    if (a.summonT <= 0 && alive < 4) {
      a.summonT = 8
      for (let i = 0; i < 2 && w.actors.filter((o) => o.summoned && !o.dead).length < 4; i++) {
        const s = spawnActor(
          w,
          { spawns: [] } as unknown as FloorPlan,
          {
            stableId: `summon:${a.id}:${w.dropN++}`,
            enemyId: "bone_thrall",
            rank: "normal",
            tx: tileAt(a.x, a.z).tx + (i === 0 ? 1 : -1),
            tz: tileAt(a.x, a.z).tz,
            affix: null,
          },
          w.floorIndex,
        )
        if(blocked(w,s.x,s.z,s.radius*0.4))continue
        s.summoned = true
        s.aggro = true
        if(w.actors.length<40)w.actors.push(s)
      }
    }
  }
}

function separate(w: World) {
  const list = w.actors.filter((a) => !a.dead)
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i]!
      const b = list[j]!
      const dx = b.x - a.x
      const dz = b.z - a.z
      const d = Math.hypot(dx, dz)
      const min = a.radius + b.radius
      if (d > 0.001 && d < min) {
        const push = ((min - d) / d) * 0.5
        const am=slide(w,a.x,a.z,-dx*push,-dz*push,a.radius*0.4)
        const bm=slide(w,b.x,b.z,dx*push,dz*push,b.radius*0.4)
        a.x=am.x;a.z=am.z;b.x=bm.x;b.z=bm.z
      }
    }
  }
}

export function step(w: World, dt: number) {
  if (w.mode === "title") return
  w.time += dt
  w.shake = Math.max(0, w.shake - dt)
  w.levelPulse = Math.max(0, w.levelPulse - dt)
  if (w.hitstop > 0) {
    w.hitstop -= dt
    return
  }
  for (const t of w.texts) t.t -= dt
  w.texts = w.texts.filter((t) => t.t > 0)
  for (const m of w.motes) {
    m.t -= dt
    m.x += m.vx * dt
    m.z += m.vz * dt
  }
  w.motes = w.motes.filter((m) => m.t > 0)
  if (w.mode !== "play" || w.overlay !== "none") {
    w.player.speed = 0
    w.edge.clear()
    w.click = null
    w.skillBuffer = null
    w.dodgeBuffer = 0
    return
  }
  if (!w.town) w.metrics.activeSeconds += dt
  const p = w.player
  const d = derive(w)
  const b = buffMod(p.statuses)
  p.hurt = Math.max(0, p.hurt - dt)
  p.lunge = Math.max(0, p.lunge - dt * 3)
  p.potionCd = Math.max(0, p.potionCd - dt)
  p.iframes = Math.max(0, p.iframes - dt)
  p.stealth = Math.max(0, p.stealth - dt)
  for (const k of Object.keys(p.cds)) p.cds[k] = Math.max(0, (p.cds[k] ?? 0) - dt)
  if (p.stamPause > 0) p.stamPause -= dt
  else p.stamina = Math.min(100, p.stamina + 22 * dt)
  const manaRegen = w.mutator === "silence" ? 0 : 1.2 + d.nrg * 0.08
  p.mana = Math.min(d.maxMana, p.mana + manaRegen * dt)
  p.hp = Math.min(d.maxHp, p.hp + (0.4 + d.vit * 0.02) * dt)
  tickStatuses(w, dt, p.statuses, p.x, p.z, (n, type) => {
    applyDamage(w, {
      x: p.x,
      z: p.z,
      amount: n,
      type,
      dot: true,
      toPlayer: true,
      canMiss: false,
      canCrit: false,
      zone: true,
    })
  })
  if (w.mode !== "play") return

  const keys = held(w)
  const edge = w.edge
  w.dodgeRecovery = Math.max(0,w.dodgeRecovery-dt)
  if (edge.has("Space")) w.dodgeBuffer=FEEL.dodgeBuffer
  if (w.dodgeBuffer > 0) {
    if(w.dodgeRecovery<=0 && p.stamina>=FEEL.dodgeCost) {dodge(w);w.dodgeBuffer=0}
    else w.dodgeBuffer=Math.max(0,w.dodgeBuffer-dt)
  }
  if (edge.has("Digit1")) usePotion(w, 0)
  if (edge.has("Digit2")) usePotion(w, 1)
  const click = w.click
  w.click = null
  if (click) {
    if (click.button === 2) requestSkill(w, "primary")
    else {
      const foe = nearestEnemy(w, w.aimX, w.aimZ)
      const drop = w.drops.find((dr) => canTakeDrop(w,dr)&&Math.hypot(dr.x - w.aimX, dr.z - w.aimZ) < 0.8)
      if (foe && Math.hypot(foe.x - w.aimX, foe.z - w.aimZ) < 1.2) {
        w.targetId = foe.id
        w.targetDropId = null
        w.dest = null
      } else if (drop) {
        w.dest = { x: drop.x, z: drop.z }
        w.targetDropId = drop.id
        w.targetId = null
      } else {
        w.dest = { x: w.aimX, z: w.aimZ }
        w.targetDropId = null
        w.targetId = null
      }
    }
  }
  if (edge.has("KeyE")) requestSkill(w, "secondary")
  if (w.skillBuffer) {
    const queued=w.skillBuffer
    const id=p.bar[queued.slot]
    if (!p.swing && w.dodgeRecovery<=0 && (p.cds[id]??0)<=0) {w.skillBuffer=null;castSkill(w,queued.slot)}
    else {queued.left-=dt;if(queued.left<=0)w.skillBuffer=null}
  }
  if (edge.has("KeyF")) interact(w)
  edge.clear()
  if(w.overlay!=="none"||w.mode!=="play")return

  const wish = wishFrom(keys, w.joyX, w.joyY)
  let mx = 0
  let mz = 0
  const moveMul = (1 + b.move) * (1 - slowOf(p.statuses))
  if (p.dodgeT > 0) {
    p.dodgeT -= dt
    const spd = d.move * 2.4
    const mv = slide(w, p.x, p.z, p.dodgeX * spd * dt, p.dodgeZ * spd * dt, 0.38)
    mx = mv.x - p.x
    mz = mv.z - p.z
    p.x = mv.x
    p.z = mv.z
    p.facing = faceToward(p.facing, p.dodgeX, p.dodgeZ, dt)
  } else if (wish.mag > 0.05) {
    w.dest = null
    w.targetId = null
    w.targetDropId = null
    const spd = d.move * moveMul
    const mv = slide(w, p.x, p.z, wish.x * spd * dt, wish.z * spd * dt, 0.38)
    mx = mv.x - p.x
    mz = mv.z - p.z
    p.x = mv.x
    p.z = mv.z
    p.facing = faceToward(p.facing, wish.x, wish.z, dt)
  } else if (w.targetId) {
    const a = w.actors.find((x) => x.id === w.targetId && !x.dead)
    if (!a) w.targetId = null
    else if (Math.hypot(a.x - p.x, a.z - p.z) <= d.range && lineOfSight(w.tiles,w.mapW,w.mapH,tileAt(p.x,p.z),tileAt(a.x,a.z))) {
      p.facing = faceToward(p.facing, a.x - p.x, a.z - p.z, dt)
      castSkill(w, "basic")
    } else {
      const dx = a.x - p.x
      const dz = a.z - p.z
      const spd = d.move * moveMul
      const mv = navigate(w, a.x, a.z, spd, dt)
      mx = mv.x - p.x
      mz = mv.z - p.z
      p.x = mv.x
      p.z = mv.z
      p.facing = faceToward(p.facing, mx, mz, dt)
    }
  } else if (w.dest) {
    const dx = w.dest.x - p.x
    const dz = w.dest.z - p.z
    const m = Math.hypot(dx, dz)
    const drop = w.drops.find(d => d.id === w.targetDropId)
    if (m < 0.2 || (drop && m < 1.1 && lineOfSight(w.tiles,w.mapW,w.mapH,tileAt(p.x,p.z),tileAt(drop.x,drop.z)))) {
      if (drop && canTakeDrop(w,drop)) takeDrop(w, drop)
      w.targetDropId = null
      w.dest = null
    }
    else {
      const spd = d.move * moveMul
      const mv = navigate(w, w.dest.x, w.dest.z, spd, dt)
      mx = mv.x - p.x
      mz = mv.z - p.z
      p.x = mv.x
      p.z = mv.z
      p.facing = faceToward(p.facing, mx, mz, dt)
      // Compare against the previous position, not the already updated player.
      if (Math.hypot(mx, mz) < 0.0001 && m > 0.4) { playerRoutes.delete(w);w.dest = null; w.targetDropId = null }
    }
  }
  p.speed = dt > 0 ? Math.hypot(mx, mz) / dt : 0

  if (p.swing) {
    p.swing.t += dt
    if (!p.swing.hit && p.swing.t >= p.swing.dur * 0.55) {
      p.swing.hit = true
      if (p.swing.skillId) {
        const sk = SKILL_MAP[p.swing.skillId]
        if (sk) strikeArc(w, sk, p.swing.aim, p.ranks[sk.id] ?? 1)
      } else basicHit(w)
    }
    if (p.swing.t >= p.swing.dur) p.swing = null
  }

  if (!w.town && w.arena && w.locked) {
    const ar = w.arena
    if (p.x < ar.x + 0.6 || p.z < ar.z + 0.6 || p.x > ar.x + ar.w - 0.6 || p.z > ar.z + ar.h - 0.6) {
      p.x = clamp(p.x, ar.x + 0.8, ar.x + ar.w - 0.8)
      p.z = clamp(p.z, ar.z + 0.8, ar.z + ar.h - 0.8)
    }
  }

  for (const a of w.actors) enemyStep(w, a, dt)
  separate(w)

  for (const pk of w.packets) {
    if (w.mode !== "play") return
    const source = w.actors.find(a => a.id === pk.from)
    if (source?.dead && !pk.persistAfterDeath) { pk.applied = true; pk.t = pk.delay + 1; continue }
    pk.t += dt
    if (!pk.applied && pk.t >= pk.delay) {
      pk.applied = true
      if (pk.launchProjectile) {
        if (w.projs.length < 32) w.projs.push({ x: pk.x, z: pk.z, vx: pk.dirx * 9, vz: pk.dirz * 9, life: 1.4, dmg: pk.dmg, type: pk.type, pierce: 0, hits: [], from: pk.from, skillId: "", status: null, split: false, friendly: false })
        continue
      }
      let hit = false
      if (pk.shape === "circle" || pk.shape === "tile") hit = inCircle(pk.x, pk.z, p.x, p.z, pk.radius)
      else hit = inLine(pk.x, pk.z, pk.dirx, pk.dirz, pk.length, pk.width, p.x, p.z)
      if (hit) {
        const from = w.actors.find((a) => a.id === pk.from)
        applyDamage(w, {
          x: p.x,
          z: p.z,
          amount: pk.dmg,
          type: pk.type,
          toPlayer: true,
          actor: from,
          canMiss: false,
          canCrit: false,
          zone: true,
        })
      }
    }
  }
  w.packets = w.packets.filter((pk) => pk.t < pk.delay + 0.25)

  for (const z of w.zones) {
    z.age += dt
    z.life -= dt
    if (z.age < z.delay) continue
    if (z.pull && !z.pulled) {
      z.pulled = true
      for (const a of w.actors) {
        if (a.dead || !inCircle(z.x, z.z, a.x, a.z, z.r)) continue
        const dx = z.x - a.x
        const dz = z.z - a.z
        const m = Math.hypot(dx, dz) || 1
        const mv = slide(w, a.x, a.z, (dx / m) * z.pull, (dz / m) * z.pull, a.radius * 0.4)
        a.x = mv.x
        a.z = mv.z
      }
    }
    z.acc += dt
    if (z.acc >= z.tick) {
      z.acc = 0
      for (const a of w.actors) {
        if (a.dead || !inCircle(z.x, z.z, a.x, a.z, z.r)) continue
        applyDamage(w, {
          x: a.x,
          z: a.z,
          amount: z.dmg,
          type: z.type,
          toPlayer: false,
          actor: a,
          canMiss: false,
          canCrit: false,
          zone: true,
          skillId:z.skillId,
        })
        if (z.status && !a.dead) addStatus(actorStatus(a), statusOf(z.status, z.type, z.rank))
      }
    }
  }
  w.zones = w.zones.filter((z) => z.life > 0)

  for (const pr of w.projs) {
    if (w.mode !== "play") return
    pr.life -= dt
    if (pr.life <= 0) continue
    pr.x += pr.vx * dt
    pr.z += pr.vz * dt
    if (blocked(w, pr.x, pr.z, 0.08)) { pr.life = 0; continue }
    if (pr.friendly) {
      for (const a of w.actors) {
        if (pr.life <= 0) break
        if (a.dead || pr.hits.includes(a.id)) continue
        if (Math.hypot(pr.x - a.x, pr.z - a.z) < a.radius + 0.25) {
          pr.hits.push(a.id)
          const sk = SKILL_MAP[pr.skillId]
          const hit = applyDamage(w, {
            x: a.x,
            z: a.z,
            amount: pr.dmg,
            type: pr.type,
            toPlayer: false,
            actor: a,
            canMiss: true,
            canCrit: true,
            zone: false,
            skillId: pr.skillId,
          })
          if (hit && pr.status && !a.dead) addStatus(actorStatus(a), statusOf(pr.status, pr.type, w.player.ranks[pr.skillId] ?? 1))
          if (hit && pr.split && w.projs.length < 32) {
            pr.split = false
            const ang = Math.atan2(-pr.vx, -pr.vz) + (18 * Math.PI) / 180
            w.projs.push({
              ...pr,
              vx: -Math.sin(ang) * 14,
              vz: -Math.cos(ang) * 14,
              dmg: pr.dmg * 0.5,
              hits: [...pr.hits],
              split: false,
              life: 0.8,
            })
          }
          if (pr.hits.length > pr.pierce) pr.life = 0
          void sk
        }
      }
    } else if (Math.hypot(pr.x - p.x, pr.z - p.z) < 0.45) {
      if (p.iframes > 0) pr.life = 0
      else {
        const from = w.actors.find((a) => a.id === pr.from)
        applyDamage(w, {
          x: p.x,
          z: p.z,
          amount: pr.dmg,
          type: pr.type,
          toPlayer: true,
          actor: from,
          canMiss: true,
          canCrit: false,
          zone: false,
        })
        pr.life = 0
      }
    }
  }
  w.projs = w.projs.filter((pr) => pr.life > 0)

  for (const t of w.traps) {
    if (w.mode !== "play") return
    t.cd = Math.max(0, t.cd - dt)
    const c = tileWorld(t.tx, t.tz)
    if (t.cd <= 0 && Math.hypot(p.x - c.x, p.z - c.z) < 0.9) {
      t.cd = 1.4
      t.t = 0.45
    }
    if (t.t > 0) {
      t.t -= dt
      if (t.t <= 0) {
        if (Math.hypot(p.x - c.x, p.z - c.z) < 1) {
          applyDamage(w, {
            x: p.x,
            z: p.z,
            amount: 8 + w.floorIndex * 2,
            type: "physical",
            toPlayer: true,
            canMiss: false,
            canCrit: false,
            zone: true,
          })
        }
      }
    }
  }

  for (const dr of [...w.drops]) {
    if (dr.gold && Math.hypot(dr.x - p.x, dr.z - p.z) < 0.85) {
      w.gold += dr.gold
      w.metrics.goldCollected += dr.gold
      floatText(w, p.x, p.z, `+${dr.gold} or`, "#d4a017")
      dr.gold = 0
      if (!dr.item) w.drops = w.drops.filter(d => d !== dr)
    }
  }
  reveal(w)
  const k = 1 - Math.exp(-dt * 8)
  w.camX += (p.x - w.camX) * k
  w.camZ += (p.z - w.camZ) * k
}

export function screenToWorld(w: World, sx: number, sy: number) {
  const px = (sx - w.viewW / 2) / (26 * w.zoom)
  const py = (sy - w.viewH / 2) / (13 * w.zoom)
  return { x: w.camX + (px + py) / 2, z: w.camZ + (py - px) / 2 }
}

export function worldToScreen(w: World, x: number, z: number) {
  const dx = x - w.camX
  const dz = z - w.camZ
  return {
    x: w.viewW / 2 + (dx - dz) * 26 * w.zoom,
    y: w.viewH / 2 + (dx + dz) * 13 * w.zoom,
  }
}

export function pointer(w: World, sx: number, sy: number, vw: number, vh: number) {
  w.viewW = vw
  w.viewH = vh
  w.pointerX = sx
  w.pointerY = sy
  const p = screenToWorld(w, sx, sy)
  w.aimX = p.x
  w.aimZ = p.z
}

export function clickAt(w: World, button: number) {
  w.click = { button }
}

export type FloorSnapshot = {
  tiles: number[]
  revealed: number[]
  actors: Actor[]
  actorStatuses: StatusInst[][]
  stairs?: World["stairs"]
  gate?: World["gate"]
  arena?: World["arena"]
  drops: Drop[]
  chests: World["chests"]
  traps: World["traps"]
  shrine: World["shrine"]
  cracked: World["cracked"]
  secret: World["secret"]
  objectiveDead: boolean
  locked: boolean
  entryGold: number
}

export type SaveBlob = {
  version: 1
  classId: ClassId
  seed: number
  floorIndex: number
  gold: number
  cleared: boolean[]
  campaignLength?:4|10
  challengeTier?:number
  highestChallenge?:number
  essence?:number
  bestiary?:Record<string,number>
  specialization?:string
  floorContract?:FloorContract|null
  rewardedObjectives?:string[]
  rewardedEnemies?:string[]
  mode?:"play"|"win"
  questDone: boolean
  mutatorPrev: string | null
  vow?: boolean
  metrics?: RunMetrics
  loreSeen?: string[]
  rngState?: number
  dropN?: number
  stashGold?: number
  floor?: FloorSnapshot
  player: Omit<Player, "swing" | "speed" | "hurt" | "lunge" | "dodgeT" | "iframes">
}

export function toSave(w: World): SaveBlob {
  const { swing: _s, speed: _p, hurt: _h, lunge: _l, dodgeT: _d, iframes: _i, ...player } = w.player
  void _s
  void _p
  void _h
  void _l
  void _d
  void _i
  return structuredClone({
    version: 1,
    classId: w.classId,
    seed: w.seed,
    floorIndex: w.floorIndex,
    gold: w.gold,
    cleared: [...w.cleared],
    campaignLength:w.campaignLength,challengeTier:w.challengeTier,highestChallenge:w.highestChallenge,essence:w.essence,bestiary:{...w.bestiary},specialization:w.specialization,floorContract:w.floorContract?{...w.floorContract,kills:[...w.floorContract.kills]}:null,rewardedObjectives:[...w.rewardedObjectives],rewardedEnemies:[...w.rewardedEnemies],mode:w.mode==="win"?"win":"play",
    questDone: w.questDone,
    mutatorPrev: w.mutatorPrev,
    vow: w.vow,
    metrics: {...w.metrics},
    loreSeen: [...w.loreSeen],
    rngState: w.rng.state(),
    dropN: w.dropN,
    stashGold: w.stashGold,
    ...(w.town ? {} : { floor: { tiles: Array.from(w.tiles), revealed: Array.from(w.revealed), actors: w.actors, actorStatuses: w.actors.map(aStatuses), stairs: w.stairs, gate: w.gate, arena: w.arena, drops: w.drops, chests: w.chests, traps: w.traps, shrine: w.shrine, cracked: w.cracked, secret: w.secret, objectiveDead: w.objectiveDead, locked: w.locked, entryGold: w.entryGold } }),
    player,
  })
}

export function applySave(data: SaveBlob): World {
  data=structuredClone(data)
  const w = createWorld(data.classId, data.seed,data.campaignLength===10)
  w.challengeTier=data.challengeTier??0;w.highestChallenge=data.highestChallenge??0;w.essence=data.essence??0;w.bestiary={...data.bestiary};w.specialization=data.specialization??"";w.floorContract=data.floorContract??null;w.rewardedObjectives=[...(data.rewardedObjectives??[])];w.rewardedEnemies=[...(data.rewardedEnemies??data.floor?.actors.filter(a=>a.dead&&!a.summoned).map(a=>(data.challengeTier??0)+":"+a.id)??[])]
  Object.assign(w.player, data.player)
  w.gold = data.gold
  w.cleared = [...data.cleared]
  w.questDone = data.questDone
  w.mutatorPrev = data.mutatorPrev
  if (data.floorIndex <= 0) enterTown(w)
  else enterFloor(w, data.floorIndex, data.mutatorPrev, data.vow ?? false)
  if (data.floorIndex > 0 && data.floor) {
    const f = data.floor
    w.tiles = Uint8Array.from(f.tiles)
    w.revealed = Uint8Array.from(f.revealed)
    w.actors = f.actors
    w.actors.forEach((a, i) => statusBag.set(a, f.actorStatuses[i] ?? []))
    if (f.stairs) w.stairs = f.stairs
    if (f.gate) w.gate = f.gate
    if (f.arena !== undefined) w.arena = f.arena
    w.drops = f.drops
    w.chests = f.chests
    w.traps = f.traps
    w.shrine = f.shrine
    w.cracked = f.cracked
    w.secret = f.secret
    w.objectiveDead = f.objectiveDead
    w.locked = f.locked
    w.entryGold = f.entryGold
  }
  // Floor initialization resets resources. Restore saved values afterwards.
  Object.assign(w.player, data.player)
  w.camX = w.player.x
  w.camZ = w.player.z
  if (data.rngState !== undefined) w.rng = makeRng(data.rngState, true)
  w.dropN = data.dropN ?? 0
  w.stashGold = data.stashGold ?? 0
  w.metrics = data.metrics ? {...data.metrics} : freshMetrics()
  w.loreSeen = data.loreSeen ? [...new Set(data.loreSeen.filter(id=>!!LORE_MAP[id]))] : []
  if(data.mode==="win")w.mode="win"
  reserveItemIds([...w.player.inv, ...w.player.stash, ...Object.values(w.player.equip), ...w.drops.map(d => d.item)])
  return w
}

export function bossAlive(w: World) {
  return w.actors.find((a) => a.rank === "boss" && !a.dead) ?? null
}

export function itemName(it: Item): string {
  if (it.baseId === "potion_hp") return "Fiole de vie"
  if (it.baseId === "potion_mana") return "Fiole de mana"
  if (it.uniqueId) {
    const u = it.uniqueId
    if (u === "ashen_bell") return "Cloche de cendre"
    if (u === "unwritten_page") return "Page non écrite"
    if (u === "hem_thread") return "Fil d’ourlet"
  }
  return BASE_MAP[it.baseId]?.name ?? "Objet"
}

export function rarityOf(it: Item): Rarity {
  return it.rarity
}
