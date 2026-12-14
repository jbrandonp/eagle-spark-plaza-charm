import {CONTRACTS,validSigil} from "./rpg"
import {NATIVE_CRAFT} from "./muse-content"
import type {Item,ClassId} from "./types"
import {maxSkillRank,skillUnlockLevel} from "./design"
import { AFFIX_MAP, BASE_MAP, CLASSES, MAP, MUTATORS, SKILL_MAP, UNIQUES, ENEMIES } from "./data"
import type { SaveBlob } from "./world"
import { validMetrics } from "./metrics"

const record = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v)
const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v)
const integer = (v: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): v is number => finite(v) && Number.isSafeInteger(v) && v >= min && v <= max
const text = (v: unknown): v is string => typeof v === "string"
const own = (map: object, key: unknown): key is string => text(key) && Object.hasOwn(map, key)
const oneOf = (v: unknown, values: readonly unknown[]) => values.includes(v)
const coordinate=(v:unknown):v is number=>finite(v)&&v>=0&&v<=MAP*2
const point = (v: unknown) => record(v) && coordinate(v.x) && coordinate(v.z)
const bool = (v: unknown) => typeof v === "boolean"
const damageTypes = ["physical", "fire", "cold", "lightning", "poison", "shadow"]
const numericFields = (v: Record<string, unknown>, keys: string[]) => keys.every(k => finite(v[k]))
const safeTree = (v: unknown,depth=0): boolean => {
  if(depth>32)return false
  if (v === null || typeof v === "boolean" || typeof v === "string") return true
  if (typeof v === "number") return finite(v)
  if (Array.isArray(v)) return v.length<=10000&&v.every(x=>safeTree(x,depth+1))
  return record(v) && Object.keys(v).every(k => !["__proto__", "prototype", "constructor"].includes(k) && safeTree(v[k],depth+1))
}
function item(v: unknown): boolean {
  if(v===null)return true
  if(!record(v)||!text(v.iid)||v.iid.length<1||v.iid.length>80||!integer(v.ilvl,1,100)||!Array.isArray(v.affixes)||v.affixes.length>4)return false
  if(oneOf(v.baseId,["potion_hp","potion_mana"]))return v.rarity==="normal"&&v.affixes.length===0&&v.uniqueId===null&&v.sigil===undefined
  if(!own(BASE_MAP,v.baseId)||!oneOf(v.rarity,["normal","magic","rare","epic","legendary"]))return false
  const allowed:Record<string,number[]>={normal:[0],magic:[1,2],rare:[3,4],epic:[4],legendary:[0]}
  if(!allowed[String(v.rarity)]!.includes(v.affixes.length))return false
  const families=new Set<string>()
  for(const roll of v.affixes){
    if(!record(roll)||!own(AFFIX_MAP,roll.id))return false
    const a=AFFIX_MAP[roll.id]!
    if(families.has(a.family)||!integer(roll.value,a.tiers[0]![0],a.tiers[a.tiers.length-1]![1]))return false
    families.add(a.family)
  }
  if(v.rarity==="legendary"?!UNIQUES.some(u=>u.id===v.uniqueId&&u.baseId===v.baseId):v.uniqueId!==null)return false
  return v.sigil===undefined||validSigil(v as unknown as Item,v.sigil)
}
function status(v: unknown): boolean {
  return record(v) && text(v.id) && oneOf(v.type, damageTypes) &&
    numericFields(v, ["left","tick","tickAcc","dps","slow","taken","armor","dmg","as","move","stun","fear"]) && finite(v.tick) && v.tick>=0.05 && v.tick<=60 && finite(v.tickAcc)&&v.tickAcc>=0&&v.tickAcc<=60 && finite(v.left)&&v.left>=-1&&v.left<=3600 && ["dps","slow","taken","armor","dmg","as","move","stun","fear"].every(k=>Math.abs(Number(v[k]))<=100000)
}
const slots = ["weapon","offhand","helm","chest","gloves","boots","amulet","ring","ring2"]
const playerNumbers = ["x","z","facing","hp","mana","stamina","stamPause","level","xp","unspent","skillPoints","potionCd","dodgeX","dodgeZ","stealth","bell"]
const playerKeys = [...playerNumbers,"attrs","ranks","bar","equip","inv","stash","potions","cds","statuses","shred"]
function player(v: unknown,cls:ClassId): boolean {
  if (!record(v) || !Object.keys(v).every(k => playerKeys.includes(k)) || !numericFields(v, playerNumbers)) return false
  if (!integer(v.level, 1, 30) || !record(v.attrs) || !["str","dex","int","vit","nrg"].every(k=>integer((v.attrs as Record<string,unknown>)[k],1,1000))) return false
  if(!integer(v.xp,0,1000000000)||!integer(v.unspent,0,145)||!integer(v.skillPoints,0,29)||!["hp","mana","stamina"].every(k=>Number(v[k])>=0&&Number(v[k])<=100000)||Number(v.stamina)>100.001)return false
  if(!coordinate(v.x)||!coordinate(v.z))return false
  if (!record(v.ranks) || !Object.entries(v.ranks).every(([k,n]) => own(SKILL_MAP,k) && SKILL_MAP[k]!.classId===cls && integer(n,0,maxSkillRank(SKILL_MAP[k]!)) && (n===0||Number(v.level)>=skillUnlockLevel(SKILL_MAP[k]!)))) return false
  if (!record(v.bar) || !own(SKILL_MAP,v.bar.primary) || !own(SKILL_MAP,v.bar.secondary)) return false
  const ranks=v.ranks
  if(![v.bar.primary,v.bar.secondary].every(k=>SKILL_MAP[k]!.classId===cls&&!SKILL_MAP[k]!.passive&&Number(ranks[k])>=1))return false
  if (!record(v.equip) || Object.keys(v.equip).length!==slots.length || !slots.every(k => {const it=(v.equip as Record<string,unknown>)[k];return item(it)&&(it===null||(record(it)&&own(BASE_MAP,it.baseId)&&BASE_MAP[it.baseId]!.slot===(k==="ring2"?"ring":k)))})) return false
  if (!Array.isArray(v.inv) || v.inv.length !== 40 || !v.inv.every(item) || !Array.isArray(v.stash) || v.stash.length !== 60 || !v.stash.every(item)) return false
  return Array.isArray(v.potions) && v.potions.length === 2 && v.potions.every(p => oneOf(p, ["hp","mana",null])) &&
    record(v.cds) && Object.entries(v.cds).every(([k,n])=>own(SKILL_MAP,k)&&finite(n)&&n>=0&&n<=3600) && Array.isArray(v.statuses) && v.statuses.length<=64 && v.statuses.every(status) && bool(v.shred)
}
function actor(v: unknown): boolean {
  return record(v) && text(v.id) && own(ENEMIES,v.enemyId) && text(v.name) && text(v.color) &&
    oneOf(v.rank,["normal","elite","guardian","boss"]) && (v.affix === null || text(v.affix)) &&
    oneOf(v.dmgType,damageTypes) && oneOf(v.attack,["circle","line","projectile","boss"]) &&
    numericFields(v,["x","z","facing","hp","maxHp","radius","defense","armor","resist","move","aggroR","range","telegraph","recoverT","homeX","homeZ","leash","cd","recover","hurt","pathCd","bellT","spikeT","summonT","phaseSaid","mlvl"]) &&
    Array.isArray(v.dmg) && v.dmg.length === 2 && v.dmg.every(finite) && Array.isArray(v.path) && v.path.length<=MAP*MAP && v.path.every(point) && Number(v.hp)>=0&&Number(v.hp)<=Number(v.maxHp)&&Number(v.maxHp)>0&&Number(v.maxHp)<=1000000&&Number(v.radius)>0&&Number(v.radius)<=5&&Number(v.move)>=0&&Number(v.move)<=100&&coordinate(v.x)&&coordinate(v.z)&&coordinate(v.homeX)&&coordinate(v.homeZ) &&
    bool(v.aggro) && bool(v.dead) && bool(v.summoned)
}
function floor(v: unknown): boolean {
  if (!record(v) || !Array.isArray(v.tiles) || v.tiles.length !== MAP * MAP || !v.tiles.every(t=>integer(t,0,3)) ||
    !Array.isArray(v.revealed) || v.revealed.length !== v.tiles.length || !v.revealed.every(t=>integer(t,0,1))) return false
  if (!Array.isArray(v.actors) || v.actors.length>256 || !v.actors.every(actor) || new Set(v.actors.map(a=>a.id)).size!==v.actors.length || !Array.isArray(v.actorStatuses) || v.actorStatuses.length !== v.actors.length ||
    !v.actorStatuses.every(s=>Array.isArray(s) && s.length<=64 && s.every(status))) return false
  return Array.isArray(v.drops) && v.drops.length<=1000 && v.drops.every(d=>record(d) && point(d) && text(d.id) && item(d.item) && integer(d.gold)) &&
    (v.stairs === undefined || point(v.stairs)) && (v.gate === undefined || point(v.gate)) && (v.arena === undefined || v.arena === null || (record(v.arena) && coordinate(v.arena.x)&&coordinate(v.arena.z)&&finite(v.arena.w)&&finite(v.arena.h)&&v.arena.w>0&&v.arena.h>0&&v.arena.x+v.arena.w<=MAP*2&&v.arena.z+v.arena.h<=MAP*2)) &&
    Array.isArray(v.chests) && v.chests.length<=32 && v.chests.every(c=>record(c) && point(c) && bool(c.opened) && oneOf(c.kind,["treasure","boss"])) &&
    Array.isArray(v.traps) && v.traps.length<=MAP*MAP && v.traps.every(t=>record(t) && integer(t.tx,0,MAP-1)&&integer(t.tz,0,MAP-1)&&numericFields(t,["cd","t"])) &&
    (v.shrine === null || (record(v.shrine) && point(v.shrine) && text(v.shrine.id) && bool(v.shrine.used))) &&
    (v.cracked === null || (record(v.cracked) && integer(v.cracked.tx,0,MAP-1)&&integer(v.cracked.tz,0,MAP-1)&&integer(v.cracked.hp,0,3))) &&
    (v.secret === null || point(v.secret)) && bool(v.objectiveDead) && bool(v.locked) && (!v.locked||record(v.arena)) && integer(v.entryGold)
}
function distinctItems(v:Record<string,unknown>):boolean{
  const p=v.player as {equip:Record<string,Item|null>;inv:(Item|null)[];stash:(Item|null)[]}
  const f=v.floor as {drops:{item:Item|null}[]}|undefined
  const ids=[...Object.values(p.equip),...p.inv,...p.stash,...(f?.drops??[]).map(d=>d.item)].filter((it):it is Item=>it!==null).map(it=>it.iid)
  return new Set(ids).size===ids.length
}
export function validSave(v: unknown): v is SaveBlob {
  return record(v) && safeTree(v) && v.version === 1 && own(CLASSES,v.classId) && integer(v.seed,1) && integer(v.floorIndex,0,v.campaignLength===10?10:4) &&
    (v.campaignLength===undefined||v.campaignLength===4||v.campaignLength===10) &&
    (v.challengeTier===undefined||integer(v.challengeTier,0,v.campaignLength===10?20:0)) && (v.highestChallenge===undefined||integer(v.highestChallenge,0,finite(v.challengeTier)?v.challengeTier:0)) &&
    (v.essence===undefined||integer(v.essence,0,1000000000)) && (v.bestiary===undefined||(record(v.bestiary)&&Object.entries(v.bestiary).every(([k,n])=>own(ENEMIES,k)&&integer(n,0,1000000000)))) &&
    (v.specialization===undefined||v.specialization===""||NATIVE_CRAFT.specializations.some(s=>s.id===v.specialization&&s.classId===v.classId)) &&
    (v.rewardedEnemies===undefined||(Array.isArray(v.rewardedEnemies)&&v.rewardedEnemies.length<=5000&&new Set(v.rewardedEnemies).size===v.rewardedEnemies.length&&v.rewardedEnemies.every(k=>text(k)&&k.length<100&&/^(?:[0-9]|1[0-9]|20):(?:[1-9]|10):/.test(k)))) &&
    (v.rewardedObjectives===undefined||(Array.isArray(v.rewardedObjectives)&&v.rewardedObjectives.length<=64&&new Set(v.rewardedObjectives).size===v.rewardedObjectives.length&&v.rewardedObjectives.every(k=>text(k)&&/^(?:[0-9]|1[0-9]|20):(?:[1-9]|10)$/.test(k)))) &&
    (v.floorContract===undefined||v.floorContract===null||(record(v.floorContract)&&own(CONTRACTS,v.floorContract.id)&&integer(v.floorContract.floor,1,v.campaignLength===10?10:4)&&integer(v.floorContract.tier,0,20)&&bool(v.floorContract.claimed)&&Array.isArray(v.floorContract.kills)&&v.floorContract.kills.length<=100&&new Set(v.floorContract.kills).size===v.floorContract.kills.length&&v.floorContract.kills.every(k=>text(k)&&k.length<100))) &&
    (v.mode===undefined||v.mode==="play"||(v.mode==="win"&&v.floorIndex===(finite(v.challengeTier)&&v.challengeTier>0?8:v.campaignLength===10?10:4)&&record(v.floor)&&v.floor.objectiveDead===true)) &&
    integer(v.gold) && Array.isArray(v.cleared) && v.cleared.length === (v.campaignLength===10?11:5) && v.cleared.every(bool) && bool(v.questDone) &&
    (v.mutatorPrev === null || MUTATORS.some(m=>m.id===v.mutatorPrev)) &&
    (v.loreSeen === undefined || (Array.isArray(v.loreSeen) && v.loreSeen.length <= 100 && v.loreSeen.every(text))) && (v.metrics === undefined || validMetrics(v.metrics)) && (v.vow === undefined || bool(v.vow)) && (v.rngState === undefined || integer(v.rngState,0,0xffffffff)) && (v.dropN === undefined || integer(v.dropN)) &&
    (v.stashGold === undefined || integer(v.stashGold)) && (v.floor === undefined || floor(v.floor)) && player(v.player,v.classId as ClassId) && distinctItems(v)
}
function canonical(v: unknown): string {
  if (Array.isArray(v)) return "[" + v.map(canonical).join(",") + "]"
  if (record(v)) return "{" + Object.keys(v).sort().map(k=>JSON.stringify(k)+":"+canonical(v[k])).join(",") + "}"
  return JSON.stringify(v) ?? "null"
}
export function checksum(v: unknown): string {
  let h = 14695981039346656037n
  for (const byte of new TextEncoder().encode(canonical(v))) h = BigInt.asUintN(64,(h ^ BigInt(byte))*1099511628211n)
  return h.toString(16).padStart(16,"0")
}
export function encodeSave(run: SaveBlob): string {
  const clean: unknown = JSON.parse(JSON.stringify(run))
  if (!validSave(clean)) throw new Error("Invalid save state")
  return JSON.stringify({ version: 1, saved_at_unix: Math.floor(Date.now()/1000), checksum: checksum(clean), run: clean })
}
export function decodeSave(raw: string): SaveBlob | null {
  if(raw.length>4_000_000)return null
  try {
    const data: unknown = JSON.parse(raw)
    if (!record(data)) return null
    if (Object.hasOwn(data,"run") || Object.hasOwn(data,"checksum")) {
      if (data.version !== 1 || !validSave(data.run) || data.checksum !== checksum(data.run)) return null
      return data.run
    }
    // Existing browser saves predate the checksum envelope.
    return validSave(data) ? data : null
  } catch {
    return null
  }
}
