import {rollItem} from "./loot"
import {BASE_MAP,AFFIX_MAP,AFFIXES,SKILLS,SKILL_MAP} from "./data"
import {NATIVE_CRAFT} from "./muse-content"
import type {Item,DamageType} from "./types"
import type {World} from "./world"
export const SETS={ward:{name:"Garde du registre"},choir:{name:"Chœur des cendres"},thread:{name:"Fil du silence"}} as const
export type SigilId=keyof typeof SETS
export const CONTRACTS={cartographer:{name:"Cartographe",description:"Révéler 80 cases praticables",target:80,reward:8},hunter:{name:"Chasseur",description:"Vaincre 8 créatures distinctes",target:8,reward:8},pilgrim:{name:"Pèlerin",description:"Utiliser un sanctuaire et vaincre le gardien",target:1,reward:10}} as const
export type ContractId=keyof typeof CONTRACTS
export type FloorContract={id:ContractId;floor:number;tier:number;kills:string[];claimed:boolean}
export function atForge(w:World){return w.mode==="play"&&(w.town||Math.hypot(w.player.x-w.gate.x,w.player.z-w.gate.z)<=2.5)}
export function validSigil(item:Item,id:unknown):id is SigilId{return typeof id==="string"&&Object.hasOwn(SETS,id)&&["helm","chest","gloves","boots","amulet"].includes(BASE_MAP[item.baseId]?.slot??"")&&item.ilvl>=7&&["rare","epic"].includes(item.rarity)}
function pay(w:World,gold:number,essence=0){if(w.gold+w.stashGold<gold||w.essence<essence)return false;const carried=Math.min(gold,w.gold);w.gold-=carried;w.stashGold-=gold-carried;w.essence-=essence;return true}
export function specialization(w:World){return NATIVE_CRAFT.specializations.find(s=>s.id===w.specialization&&s.classId===w.classId)}
export function chooseSpecialization(w:World,id:string){
 const s=NATIVE_CRAFT.specializations.find(s=>s.id===id&&s.classId===w.classId)
 if(!s||!atForge(w)||w.player.level<s.unlock||w.specialization===id||SKILLS.filter(k=>k.classId===w.classId&&k.tree===s.tree).reduce((n,k)=>n+(w.player.ranks[k.id]??0),0)<3||!pay(w,s.price))return false
 w.specialization=id;w.log="Voie choisie : "+s.name;return true
}
export function specializationMultiplier(w:World,type:DamageType,skillId?:string,zone=false){const s=specialization(w);return s&&(!s.condition||s.condition===type||s.condition===(zone?"zone":SKILL_MAP[skillId??""]?.delivery))?1+s.damage:1}
export function salvage(w:World,index:number){
 const item=w.player.inv[index];if(!atForge(w)||!item||!BASE_MAP[item.baseId]||item.rarity==="legendary")return false
 const rank=["normal","magic","rare","epic"].indexOf(item.rarity);if(rank<0)return false
 w.essence+=NATIVE_CRAFT.salvage[rank]!;w.player.inv[index]=null;w.log="Essence récupérée.";return true
}
export function inscribe(w:World,index:number,id:SigilId){
 const item=w.player.inv[index];if(!atForge(w)||w.player.level<7||!item||item.sigil||!validSigil(item,id)||!pay(w,70,12))return false
 w.player.inv[index]={...item,sigil:id};w.log="Sceau inscrit : "+SETS[id].name;return true
}
export function forge(w:World,index:number,operation:"enchant"|"promote",affixIndex=0){
 const item=w.player.inv[index],recipe=NATIVE_CRAFT[operation]
 if(!recipe||!atForge(w)||!item||!BASE_MAP[item.baseId]||item.rarity==="legendary"||w.gold+w.stashGold<recipe.gold||w.essence<recipe.essence)return false
 const next:Item={...item,affixes:item.affixes.map(a=>({...a}))}
 const tier=(item.ilvl<6?0:item.ilvl<12?1:2)+(item.rarity==="epic"?1:0)
 if(operation==="enchant"){
  if(!Number.isSafeInteger(affixIndex)||affixIndex<0||affixIndex>=next.affixes.length||!["magic","rare","epic"].includes(item.rarity))return false
  const families=new Set(next.affixes.filter((_,i)=>i!==affixIndex).map(a=>AFFIX_MAP[a.id]?.family))
  const pool=AFFIXES.filter(a=>!families.has(a.family));if(!pool.length)return false
  const chosen=w.rng.pick(pool),range=chosen.tiers[Math.min(tier,chosen.tiers.length-1)]!
  next.affixes[affixIndex]={id:chosen.id,value:w.rng.int(range[0],range[1])}
 }else{
  if(item.rarity!=="normal"&&item.rarity!=="magic")return false
  next.rarity=item.rarity==="normal"?"magic":"rare"
  next.affixes=rollItem(w.rng,item.ilvl,next.rarity).affixes
 }
 if(!pay(w,recipe.gold,recipe.essence))return false
 w.player.inv[index]=next;w.log="La forge a changé le legs.";return true
}
export function chooseContract(w:World,id:ContractId){
 if(w.town||!atForge(w)||w.floorContract||!Object.hasOwn(CONTRACTS,id)||w.actors.some(a=>a.dead&&!a.summoned)||w.rewardedEnemies.some(key=>key.startsWith(w.challengeTier+":"+w.floorIndex+":")))return false
 w.floorContract={id,floor:w.floorIndex,tier:w.challengeTier,kills:[],claimed:false};w.log=CONTRACTS[id].description;return true
}
export function contractProgress(w:World){const c=w.floorContract;if(!c||w.town||c.floor!==w.floorIndex||c.tier!==w.challengeTier)return 0
 if(c.id==="cartographer")return w.revealed.reduce((n,r,i)=>n+(r&&w.tiles[i]!==0?1:0),0)
 if(c.id==="hunter")return c.kills.length
 return w.shrine?.used&&w.objectiveDead?1:0
}
export function claimContract(w:World){const c=w.floorContract;if(!c||c.claimed||w.mode!=="play"||!w.objectiveDead||w.town||c.floor!==w.floorIndex||c.tier!==w.challengeTier||contractProgress(w)<CONTRACTS[c.id].target)return false;c.claimed=true;w.essence+=CONTRACTS[c.id].reward;return true}
