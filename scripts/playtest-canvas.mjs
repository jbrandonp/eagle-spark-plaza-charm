import {compileGame} from "./compile-game.mjs"
import {createRequire} from "node:module"
import {join} from "node:path"
import {mkdirSync,writeFileSync} from "node:fs"
const {dir,dispose}=compileGame()
const require=createRequire(join(dir,"package.json"))
const W=require("./world.js"),D=require("./data.js"),P=require("./path.js"),R=require("./rpg.js"),S=require("./save.js"),N=require("./muse-content.js")
const args=Object.fromEntries(process.argv.slice(2).filter(s=>s.startsWith("--")).map(s=>{const [key,value]=s.slice(2).split("=");return [key,value??true]}))
const buildIndex=Number(args.build??-1)
const goal=Number(args.tier??0),seeds=args.seed?[Number(args.seed)]:[12,99],classes=args.class?[args.class]:Object.keys(D.CLASSES)
if(!Number.isInteger(buildIndex)||buildIndex< -1||buildIndex>2||!Number.isInteger(goal)||goal<0||goal>20||classes.some(c=>!D.CLASSES[c])||seeds.some(s=>!Number.isSafeInteger(s)||s<1)){dispose();throw Error("Invalid playtest options")}
const dt=1/30,maxTicks=Number(args.ticks??(90000+goal*35000))
if(!Number.isInteger(maxTicks)||maxTicks<1||maxTicks>1000000){dispose();throw Error("Invalid tick budget")}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const visible=(w,a)=>P.lineOfSight(w.tiles,w.mapW,w.mapH,P.tileAt(w.player.x,w.player.z),P.tileAt(a.x,a.z))
const aim=(w,p)=>{w.aimX=p.x;w.aimZ=p.z}
const click=(w,p)=>{aim(w,p);W.clickAt(w,0)}
const supply=w=>buildIndex>=0||w.classId==="nightwire"
const ranged=w=>w.classId==="lector"&&buildIndex===2||w.classId==="nightwire"&&buildIndex===1
const refine=w=>w.classId==="lector"&&buildIndex===2||w.classId==="vigile"&&buildIndex===0||w.classId==="nightwire"&&(buildIndex<=1)
const score=(w,d)=>d.maxHp*(supply(w)?.85:.45)+d.armor*(supply(w)?1.15:.55)+d.maxMana*.14+d.ar*.12+(d.dmin+d.dmax)*d.aps*1.6+d.thorns*3+d.crit*20+Object.values(d.flat).reduce((a,b)=>a+b,0)*2+Object.values(d.res).reduce((a,b)=>a+b,0)*(supply(w)?60:25)+d.move*5+d.uniques.length*7
function build(w){
 const p=w.player
 while(p.unspent>0){const phase=p.unspent%5;const durable=supply(w)?3:2;W.spendAttr(w,phase<durable?"vit":phase===durable||w.classId==="nightwire"&&refine(w)?"dex":w.classId==="lector"||w.classId==="vigile"&&buildIndex===0?"int":"str")}
 const primary=D.CLASSES[w.classId].primary,secondary=D.CLASSES[w.classId].secondary
 const chosen=buildIndex>=0?N.NATIVE_CRAFT.specializations.filter(s=>s.classId===w.classId)[buildIndex]:N.NATIVE_CRAFT.specializations.find(s=>s.classId===w.classId&&s.tree===D.SKILL_MAP[primary].tree)
 const tree=buildIndex>=0?D.SKILLS.filter(s=>s.classId===w.classId&&s.tree===chosen?.tree):[]
 const preferred=w.classId==="lector"&&buildIndex===2?["lector_erase","lector_mark","lector_bolt"]:w.classId==="vigile"&&buildIndex===0?["vigile_rebuke","vigile_lantern","vigile_aegis"]:[]
 const priorities=buildIndex<0?[primary,secondary,...D.SKILLS.filter(s=>s.classId===w.classId).map(s=>s.id)]:[...preferred,...tree.filter(s=>s.passive).map(s=>s.id),...tree.filter(s=>s.delivery!=="self").map(s=>s.id),...tree.map(s=>s.id),primary,secondary,...D.SKILLS.filter(s=>s.classId===w.classId).map(s=>s.id)]
 while(p.skillPoints>0){let prior=p.skillPoints;for(const id of priorities){W.spendSkill(w,id);if(p.skillPoints<prior)break}if(p.skillPoints===prior)break}
 for(let i=0;i<p.inv.length;i++){
  const item=p.inv[i];if(!item)continue;const base=D.BASE_MAP[item.baseId];if(!base)continue
  const slot=base.slot==="ring"&&p.equip.ring&&!p.equip.ring2?"ring2":base.slot
  const before=W.derive(w),after=W.derive({...w,player:{...p,equip:{...p.equip,[slot]:item}}})
  if(after.activeSlots.includes(slot)&&score(w,after)>score(w,before)+.01&&(slot!=="weapon"||[primary,secondary].every(id=>!D.SKILL_MAP[id].tags.length||D.SKILL_MAP[id].tags.some(t=>after.tags.includes(t)))))W.equipItem(w,"inv",i)
 }
 if(buildIndex>=0){
  const d=W.derive(w),active=tree.filter(s=>!s.passive&&(p.ranks[s.id]??0)>0&&(!s.tags.length||s.tags.some(t=>d.tags.includes(t))))
  const attacks=active.filter(s=>s.delivery!=="self"),support=active.filter(s=>s.delivery==="self")
  const fallback=[D.SKILL_MAP[primary],D.SKILL_MAP[secondary]].filter(s=>s&&!s.passive&&(!s.tags.length||s.tags.some(t=>d.tags.includes(t))))
  const first=attacks[0]??fallback.find(s=>s.delivery!=="self")??active[0];const second=[...support,...attacks.slice(1),...fallback].find(s=>s.id!==first?.id)
  if(first)W.setBar(w,first.id,"primary");if(second)W.setBar(w,second.id,"secondary")
  if(w.classId==="lector"&&buildIndex===2&&p.ranks.lector_erase>0&&p.ranks.lector_mark>0){W.setBar(w,"lector_mark","primary");W.setBar(w,"lector_erase","secondary")}
  if(w.classId==="vigile"&&buildIndex===0&&p.ranks.vigile_lantern>0){W.setBar(w,"vigile_lantern","primary");if(p.ranks.vigile_aegis>0)W.setBar(w,"vigile_aegis","secondary");else W.setBar(w,"vigile_rebuke","secondary")}
 }
 if(supply(w)&&!w.specialization&&chosen&&R.atForge(w))R.chooseSpecialization(w,chosen.id)
 if(supply(w)&&!w.town&&R.atForge(w)&&!w.floorContract)R.chooseContract(w,"hunter")
 if(supply(w)&&R.atForge(w)){
  // Use existing economic rules, never inject items or currency.
  for(let i=0;i<p.inv.length;i++){
   const it=p.inv[i];if(!it||!D.BASE_MAP[it.baseId])continue
   const base=D.BASE_MAP[it.baseId],slot=base.slot==="ring"&&p.equip.ring&&!p.equip.ring2?"ring2":base.slot
   const worn=p.equip[slot];if(worn&&it.rarity!=="legendary"&&it.ilvl+2<worn.ilvl)R.salvage(w,i)
  }
  if(p.level>=7){for(const slot of ["helm","chest","gloves","boots","amulet"]){
   const worn=p.equip[slot];if(!worn||worn.sigil||!R.validSigil(worn,"ward")||!p.inv.includes(null))continue
   W.unequip(w,slot);const i=p.inv.indexOf(worn);if(i>=0){R.inscribe(w,i,"ward");W.equipItem(w,"inv",i)}
  }}
 }
 if(w.town){
  for(let i=0;i<p.inv.length;i++)if(p.inv[i]&&p.inv[i].rarity!=="legendary")W.sellItem(w,i)
  if(!w.specialization&&chosen)R.chooseSpecialization(w,chosen.id)
  W.healTown(w);if(p.potions.includes(null))W.buyPotion(w,"hp");if(p.potions.includes(null))W.buyPotion(w,"mana")
 }
}
function nearest(w,points){
 const a=P.tileAt(w.player.x,w.player.z),tiles=W.routeTiles(w)
 let best=null,dist=Infinity
 for(const p of points){
  const b=P.tileAt(p.x,p.z)
  const d=distance(w.player,p)
  if(d*.1>=dist)continue
  const path=P.astar(tiles,w.mapW,w.mapH,a,b)
  if(!path.length&&(a.tx!==b.tx||a.tz!==b.tz))continue
  const cost=path.length*2+d*.1
  if(cost<dist){dist=cost;best=p}
 }
 return best
}
function danger(w){
 const p=w.player
 for(const packet of w.packets){
  if(packet.applied||packet.delay-packet.t>.20)continue
  const dx=p.x-packet.x,dz=p.z-packet.z
  const radial=packet.shape==="circle"||packet.shape==="tile"
  const forward=dx*packet.dirx+dz*packet.dirz
  const lateral=dx*packet.dirz-dz*packet.dirx
  if(radial?Math.hypot(dx,dz)>packet.radius+.25:forward<0||forward>packet.length+.3||Math.abs(lateral)>packet.width/2+.3)continue
  const normal=radial?{x:dx,z:dz}:{x:packet.dirz,z:-packet.dirx}
  if(!radial&&lateral<0){normal.x=-normal.x;normal.z=-normal.z}
  const angle=Math.atan2(normal.z,normal.x)
  for(const a of [angle,angle+Math.PI/2,angle-Math.PI/2,angle+Math.PI]){
   const x=Math.cos(a),z=Math.sin(a)
   const at=P.tileAt(p.x+x*1.5,p.z+z*1.5)
   if(!P.walkable(w.tiles,w.mapW,w.mapH,at.tx,at.tz))continue
   return {x,z}
  }
 }
 return null
}
function castable(w,id,target){
 const s=D.SKILL_MAP[id],p=w.player
 if(!s||s.passive||p.swing||p.mana<s.mana||p.stamina<s.stamina+(supply(w)?25:12)||(p.cds[id]??0)>0||w.dodgeRecovery>0)return false
 if(s.delivery==="self"){if(s.consumePotion)return p.hp<W.derive(w).maxHp*.6&&p.potions.includes("hp");if(s.stealth)return p.hp<W.derive(w).maxHp*.55&&p.stealth<=0&&distance(p,target)<3;return !!target&&distance(p,target)<4}
 if(!target||!visible(w,target))return false
 const reach=s.delivery==="projectile"?(ranged(w)?Math.min(10,s.speed*s.lifetime*.8):Math.min(s.range||8,s.speed*s.lifetime)):s.delivery==="nova"?s.radius:s.range
 return distance(p,target)<=reach
}
// Ranged pilots move through ordinary directional inputs. Prefer open ground
// at useful casting distance, not melee auto-attack or repeated dodge spam.
function rangedMove(w,target){
 const p=w.player,d=distance(p,target),tiles=W.routeTiles(w)
 if(d>8||!visible(w,target))return null
 const nearby=w.actors.filter(a=>!a.dead&&distance(p,a)<4)
 const closest=nearby.sort((a,b)=>distance(p,a)-distance(p,b))[0]??target
 const a=Math.atan2(p.z-closest.z,p.x-closest.x)
 const desired=d<3.8?5.5:6.5
 let best=null,bestScore=-Infinity
 for(const offset of [0,Math.PI/4,-Math.PI/4,Math.PI/2,-Math.PI/2,Math.PI]){
  const x=Math.cos(a+offset),z=Math.sin(a+offset)
  const next={x:p.x+x*1.1,z:p.z+z*1.1}
  if(![[-.4,0],[.4,0],[0,-.4],[0,.4],[0,0]].every(([dx,dz])=>{const t=P.tileAt(next.x+dx,next.z+dz);return P.walkable(tiles,w.mapW,w.mapH,t.tx,t.tz)}))continue
  if(!P.lineOfSight(tiles,w.mapW,w.mapH,P.tileAt(next.x,next.z),P.tileAt(target.x,target.z)))continue
  const gap=nearby.length?Math.min(...nearby.map(a=>distance(next,a))):distance(next,target)
  const score=Math.min(gap,5)*2-Math.abs(distance(next,target)-desired)
  if(score>bestScore){bestScore=score;best={x,z}}
 }
 if(!best||d>=4.5&&nearby.length===0)return null
 return best
}
function attempt(cls,seed){
 let w=W.createWorld(cls,seed,true)
 let ticks=0,maxFloor=0,lastFloor=-1,lastTier=-1,enemy=null,destination=null,reason="budget",floorTicks=0,stuck=0,lastPosition={x:w.player.x,z:w.player.z},minHp=1,saveRounds=0
 const tierResults=[],floors=new Set(),began=performance.now()
 let lastSaveFloor=-1,lastSaveTier=-1,lootTarget=null,lootTicks=0
 const ignored=new Set()
 for(;ticks<maxTicks;ticks++){
  if(w.mode==="win"){
   if(w.challengeTier>0)tierResults.push({tier:w.highestChallenge,deaths:w.metrics.deaths,seconds:w.metrics.activeSeconds})
   if(w.highestChallenge>=goal){reason="win";break}
   if(!W.startChallenge(w)){reason="challenge unavailable";break}
  }
  if(w.mode==="dead"){if(w.metrics.deaths>=8){reason="death limit";break}W.restartFloor(w);enemy=null;destination=null}
  if(w.overlay==="descent"){W.descend(w);continue}
  if(w.overlay==="shrine"){W.shrineChoice(w,true);if(w.shrine&&!w.shrine.used){if(destination)ignored.add(destination);destination=null}W.step(w,dt);continue}
  if(w.overlay!=="none"){if(w.overlay==="level"||w.overlay==="char")build(w);w.overlay="none"}
  if(w.floorIndex!==lastFloor||w.challengeTier!==lastTier){lastFloor=w.floorIndex;lastTier=w.challengeTier;floorTicks=0;enemy=null;destination=null;lootTarget=null;lootTicks=0;ignored.clear();build(w)}
  maxFloor=Math.max(maxFloor,w.floorIndex)
  if(w.floorIndex>0){floors.add(w.challengeTier+":"+w.floorIndex);floorTicks++}
  if(floorTicks>18000){reason="floor timeout";break}
  if(ticks%15===0){
   if(w.floorIndex!==lastSaveFloor||w.challengeTier!==lastSaveTier){
    const snapshot=S.decodeSave(S.encodeSave(W.toSave(w)))
    if(!snapshot)throw Error("Real playthrough save rejected")
    // Load only at a natural floor-entry checkpoint; never inject combat state.
    w=W.applySave(snapshot);lastSaveFloor=w.floorIndex;lastSaveTier=w.challengeTier;saveRounds++;enemy=null;destination=null
   }
   build(w)
  }
  const p=w.player,d=W.derive(w)
  minHp=Math.min(minHp,p.hp/d.maxHp)
  if(w.player.hp<d.maxHp*(refine(w)?.68:.55)){const i=w.player.potions.indexOf("hp");if(i>=0)W.usePotion(w,i)}
  if(w.player.mana<d.maxMana*.3){const i=w.player.potions.indexOf("mana");if(i>=0)W.usePotion(w,i)}
  const threat=danger(w)
  if(threat&&p.stamina>=25&&w.dodgeRecovery<=0&&(!p.swing||p.swing.hit||p.hp<d.maxHp*.45)){w.joyX=(threat.x-threat.z)/Math.SQRT2;w.joyY=-(threat.x+threat.z)/Math.SQRT2;w.edge.add("Space");W.step(w,dt);w.joyX=0;w.joyY=0;continue}
  if(w.town){if(distance(p,w.townGate)<1.6)W.interact(w);else if(ticks%12===0||!w.dest)click(w,w.townGate);W.step(w,dt);continue}
  if(ticks%12===0||!enemy||enemy.dead){
   const boss=w.locked?w.actors.find(a=>!a.dead&&a.rank==="boss"):null
   enemy=boss??nearest(w,w.actors.filter(a=>!a.dead&&(!w.objectiveDead||(!ranged(w)&&distance(p,a)<4))))
   if(w.locked&&enemy&&w.arena&&!(enemy.x>w.arena.x&&enemy.z>w.arena.z&&enemy.x<w.arena.x+w.arena.w&&enemy.z<w.arena.z+w.arena.h))enemy=w.actors.find(a=>!a.dead&&a.rank==="boss")??null
  }
  if(ranged(w)&&w.objectiveDead)enemy=null
  if(enemy&&!enemy.dead){
   aim(w,enemy)
   const id=p.bar.primary,id2=p.bar.secondary
   const kite=ranged(w)?rangedMove(w,enemy):null
   if(refine(w)&&D.SKILL_MAP[id2]?.delivery==="self"&&castable(w,id2,enemy)&&!p.statuses.some(s=>s.id===D.SKILL_MAP[id2].buff?.id&&s.left>1))W.requestSkill(w,"secondary")
   else if(castable(w,id,enemy))W.requestSkill(w,"primary")
   else if(castable(w,id2,enemy))W.requestSkill(w,"secondary")
   if(kite){w.joyX=(kite.x-kite.z)/Math.SQRT2;w.joyY=-(kite.x+kite.z)/Math.SQRT2}
   else if(ranged(w)&&visible(w,enemy)&&distance(p,enemy)>d.range&&distance(p,enemy)<8){
    if(w.targetId||w.dest){const dx=p.x-enemy.x,dz=p.z-enemy.z,n=Math.hypot(dx,dz)||1;w.joyX=(dx-dz)/n/Math.SQRT2*.1;w.joyY=-(dx+dz)/n/Math.SQRT2*.1}
   }else if(ticks%10===0||w.targetId!==enemy.id)W.clickAt(w,0)
  }else{
   if(ticks%12===0||!destination){
    const drops=w.drops.filter(dr=>dr.gold>0||dr.item&&(dr.item.baseId.startsWith("potion")?p.potions.includes(null):p.inv.includes(null)))
    const targets=[...drops,...w.chests.filter(c=>!c.opened)].filter(x=>!ignored.has(x))
    const last=w.challengeTier>0?8:w.campaignLength
    const exit=supply(w)&&w.objectiveDead&&w.floorIndex<last?w.gate:w.stairs
    destination=nearest(w,targets)??exit
   }
   if(destination===lootTarget)lootTicks++;else{lootTarget=destination;lootTicks=0}
   if(lootTicks>450&&destination!==w.stairs&&destination!==w.gate){ignored.add(destination);destination=null;lootTarget=null;continue}
   if(distance(p,destination)<1.2){W.interact(w);destination=null}
   else if(ticks%10===0||!w.dest)click(w,destination)
  }
  W.step(w,dt);w.joyX=0;w.joyY=0
  if(ticks%30===0){const now={x:p.x,z:p.z};if(distance(now,lastPosition)<.1)stuck++;else stuck=0;lastPosition=now;if(stuck>30){enemy=null;destination=null;stuck=0}}
 }
 return {class:cls,seed,goal,build:buildIndex,specialization:w.specialization,bar:[w.player.bar.primary,w.player.bar.secondary],outcome:reason,floor:w.floorIndex,maxFloor,highestTier:w.highestChallenge,level:w.player.level,kills:w.metrics.kills,deaths:w.metrics.deaths,dodges:w.metrics.dodges,seconds:w.metrics.activeSeconds,cpuSeconds:(performance.now()-began)/1000,minHpRatio:minHp,saveRounds,floorsVisited:floors.size,tierResults,position:[w.player.x,w.player.z],lastLog:w.log,objectiveDead:w.objectiveDead,target:w.targetId,destination:w.dest,remaining:w.actors.filter(a=>!a.dead).map(a=>({id:a.id,hp:a.hp,x:a.x,z:a.z})).slice(0,12),ticks}
}
try{
 const rows=[]
 for(const cls of classes)for(const seed of seeds){const row=attempt(cls,seed);rows.push(row);console.log("CANVAS_PLAYTEST",JSON.stringify(row))}
 const summary={schema:1,attempts:rows.length,wins:rows.filter(r=>r.outcome==="win").length,goal,rows,note:"Action APIs and ordinary input commands only; bot observes simulation state, no equipment, health, enemy or progression injection. Not human acceptance."}
 mkdirSync("qa-artifacts",{recursive:true});writeFileSync("qa-artifacts/canvas-playtests.json",JSON.stringify(summary,null,2))
 console.log("CANVAS_MATRIX",JSON.stringify({attempts:summary.attempts,wins:summary.wins,goal}))
 if(args.strict&&summary.wins!==summary.attempts)process.exitCode=1
}finally{dispose()}
