import {BASE_MAP,AFFIX_MAP,CLASSES,SKILL_MAP,UNIQUES,ENEMIES} from "./data"
import {LORE_MAP} from "./narrative"
import {NATIVE_CRAFT} from "./muse-content"
import {createWorld,enterFloor,nextDescent,derive,type World,type Equip} from "./world"
import {maxSkillRank,skillUnlockLevel} from "./design"
import {validSigil} from "./rpg"
import {reserveItemIds} from "./loot"
import type {Item,ClassId,Rarity} from "./types"
const kind="sota-checkpoint-v1"
const rarities: Rarity[]=["normal","magic","rare","epic","legendary"]
const slots=["weapon","offhand","helm","chest","gloves","boots","amulet","ring","ring2"] as const
const own=(o:object,k:unknown):k is string=>typeof k==="string"&&Object.hasOwn(o,k)
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==="object"&&!Array.isArray(v)
const integer=(v:unknown,min:number,max:number):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=min&&v<=max
type PortableItem=Omit<Item,"iid">
type Checkpoint={classId:ClassId;seed:number;floor:number;tier:number;highest:number;level:number;xp:number;gold:number;protectedGold:number;essence:number;skillPoints:number;ranks:Record<string,number>;bar:string[];equipment:Partial<Record<keyof Equip,PortableItem>>;inventory:PortableItem[];stash:PortableItem[];specialization:string;completed:number[];lore:string[];bestiary:Record<string,number>;potions:number[]}
function itemValid(v:unknown):v is PortableItem{
 if(!record(v)||!own(BASE_MAP,v.baseId)||!rarities.includes(v.rarity as Rarity)||!integer(v.ilvl,1,100)||!Array.isArray(v.affixes)||v.affixes.length>4)return false
 const rank=rarities.indexOf(v.rarity as Rarity),n=v.affixes.length
 if(![[0],[1,2],[3,4],[4],[0]][rank]!.includes(n))return false
 const families=new Set<string>()
 for(const roll of v.affixes){if(!record(roll)||!own(AFFIX_MAP,roll.id))return false;const a=AFFIX_MAP[roll.id]!;if(families.has(a.family)||!integer(roll.value,a.tiers[0]![0],a.tiers[a.tiers.length-1]![1]))return false;families.add(a.family)}
 if(rank===4?!UNIQUES.some(u=>u.id===v.uniqueId&&u.baseId===v.baseId):v.uniqueId!==null)return false
 return v.sigil===undefined||validSigil(v as unknown as Item,v.sigil)
}
export function validCheckpoint(v:unknown):v is Checkpoint{
 if(!record(v)||!own(CLASSES,v.classId)||!integer(v.seed,1,Number.MAX_SAFE_INTEGER)||!integer(v.floor,1,10)||!integer(v.tier,0,20)||!integer(v.highest,0,v.tier))return false
 if(v.tier>0&&(v.floor<7||v.floor>8||v.highest>=v.tier))return false
 if(!integer(v.level,1,30)||!integer(v.xp,0,1000000000)||!integer(v.gold,0,1000000000)||!integer(v.protectedGold,0,1000000000)||!integer(v.essence,0,1000000)||!integer(v.skillPoints,0,29))return false
 if(!record(v.ranks)||!Array.isArray(v.bar)||v.bar.length!==2)return false
 const cls=v.classId,level=v.level,ranks=v.ranks
 if(!Object.entries(ranks).every(([id,n])=>own(SKILL_MAP,id)&&SKILL_MAP[id]!.classId===cls&&integer(n,1,maxSkillRank(SKILL_MAP[id]!))&&level>=skillUnlockLevel(SKILL_MAP[id]!)))return false
 if(Object.values(ranks).reduce<number>((n,x)=>n+Number(x),0)+v.skillPoints>level+1)return false
 if(!v.bar.every(id=>own(SKILL_MAP,id)&&!SKILL_MAP[id]!.passive&&Number(ranks[id])>=1))return false
 if(!record(v.equipment)||!Object.entries(v.equipment).every(([slot,it])=>slots.includes(slot as keyof Equip)&&itemValid(it)&&BASE_MAP[it.baseId]!.slot===(slot==="ring2"?"ring":slot)))return false
 if(!Array.isArray(v.inventory)||v.inventory.length>40||!v.inventory.every(itemValid)||!Array.isArray(v.stash)||v.stash.length>60||!v.stash.every(itemValid))return false
 if(v.specialization!==""&&!NATIVE_CRAFT.specializations.some(s=>s.id===v.specialization&&s.classId===cls&&level>=s.unlock&&Object.entries(ranks).filter(([id])=>SKILL_MAP[id]?.tree===s.tree).reduce((n,[,x])=>n+Number(x),0)>=3))return false
 if(!Array.isArray(v.completed)||v.completed.length>10||new Set(v.completed).size!==v.completed.length||!v.completed.every(n=>integer(n,1,10)))return false
 if(!Array.isArray(v.lore)||v.lore.length>18||!v.lore.every(id=>own(LORE_MAP,id))||!record(v.bestiary)||!Object.entries(v.bestiary).every(([id,n])=>own(ENEMIES,id)&&integer(n,0,1000000)))return false
 return Array.isArray(v.potions)&&v.potions.length===2&&v.potions.every(n=>integer(n,0,20))
}
const strip=(it:Item):PortableItem=>({baseId:it.baseId,rarity:it.rarity,ilvl:it.ilvl,affixes:it.affixes.map(a=>({...a})),uniqueId:it.uniqueId,...(it.sigil?{sigil:it.sigil}:{})})
export function checkpoint(w:World):Checkpoint|null{
 if(w.mode!=="play")return null
 const floor=w.town?nextDescent(w)?.index:w.floorIndex
 if(!floor||(!w.town&&(Math.hypot(w.player.x-w.gate.x,w.player.z-w.gate.z)>2.5||w.actors.some(a=>a.dead||a.hp<a.maxHp)||w.drops.length||w.floorContract||w.objectiveDead||w.chests.some(c=>c.opened)||w.shrine?.used)))return null
 if(w.rewardedObjectives.includes(w.challengeTier+":"+floor)||w.rewardedEnemies.some(key=>key.startsWith(w.challengeTier+":"+floor+":")))return null
 const p=w.player
 const result={classId:w.classId,seed:w.seed,floor,tier:w.challengeTier,highest:w.highestChallenge,level:p.level,xp:p.xp,gold:w.gold,protectedGold:w.stashGold,essence:w.essence,skillPoints:p.skillPoints,ranks:{...p.ranks},bar:[p.bar.primary,p.bar.secondary],equipment:Object.fromEntries(Object.entries(p.equip).filter(([,it])=>!!it).map(([slot,it])=>[slot,strip(it!)])),inventory:p.inv.filter((it):it is Item=>!!it).map(strip),stash:p.stash.filter((it):it is Item=>!!it).map(strip),specialization:w.specialization,completed:w.cleared.flatMap((done,i)=>done?[i]:[]),lore:[...w.loreSeen],bestiary:{...w.bestiary},potions:[p.potions.filter(x=>x==="hp").length,p.potions.filter(x=>x==="mana").length]}
 return validCheckpoint(result)?result:null
}
async function hash(payload:string){return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(payload))),x=>x.toString(16).padStart(2,"0")).join("")}
export async function exportCheckpoint(w:World):Promise<string|null>{const p=checkpoint(w);if(!p)return null;const payload=JSON.stringify(p);return JSON.stringify({format:kind,payload,checksum:await hash(payload)})}
export async function importCheckpoint(raw:string):Promise<World|null>{
 try{if(raw.length>4000000)return null;const env=JSON.parse(raw);if(env.format!==kind||typeof env.payload!=="string"||await hash(env.payload)!==env.checksum)return null;const p=JSON.parse(env.payload);if(!validCheckpoint(p))return null;return restoreCheckpoint(p)}catch{return null}
}
export function restoreCheckpoint(p:Checkpoint):World{
 const w=createWorld(p.classId,p.seed,true),player=w.player
 w.gold=p.gold;w.stashGold=p.protectedGold;w.essence=p.essence;w.challengeTier=p.tier;w.highestChallenge=p.highest;w.specialization=p.specialization
 w.cleared=Array.from({length:11},(_,i)=>p.completed.includes(i));if(p.tier>0){w.cleared[7]=p.floor===8;w.cleared[8]=false}w.loreSeen=[...new Set(p.lore)];w.bestiary={...p.bestiary};w.metrics.kills=Object.values(p.bestiary).reduce((a,b)=>a+b,0)
 player.level=p.level;player.xp=p.xp;player.unspent=5*(p.level-1);player.skillPoints=p.skillPoints;player.ranks={...p.ranks};player.bar={primary:p.bar[0]!,secondary:p.bar[1]!}
 let seq=1000000;const item=(v:PortableItem):Item=>({baseId:v.baseId,rarity:v.rarity,ilvl:v.ilvl,uniqueId:v.uniqueId,affixes:v.affixes.map(a=>({id:a.id,value:a.value})),...(v.sigil?{sigil:v.sigil}:{}),iid:"it"+(++seq).toString(36)})
 player.equip=Object.fromEntries(slots.map(s=>[s,p.equipment[s]?item(p.equipment[s]!):null])) as Equip
 player.inv=Array.from({length:40},(_,i)=>p.inventory[i]?item(p.inventory[i]!):null)
 player.stash=Array.from({length:60},(_,i)=>p.stash[i]?item(p.stash[i]!):null)
 player.potions=[p.potions[0]!>0?"hp":p.potions[1]!>1?"mana":null,p.potions[1]!>0?"mana":p.potions[0]!>1?"hp":null]
 reserveItemIds([...player.inv,...player.stash,...Object.values(player.equip)])
 enterFloor(w,p.floor);player.hp=derive(w).maxHp;player.mana=derive(w).maxMana
 w.log="Point de reprise transféré. Répartis tes attributs avant le combat."
 return w
}
