import assert from "node:assert/strict"
import test from "node:test"
import {SKILLS,BASES,AFFIX_MAP} from "./data"
import {createWorld,enterFloor,castSkill,derive,spendSkill,step,toSave,restartFloor,applySave} from "./world"
import {makeStarter} from "./loot"
import {forge} from "./rpg"
import {encodeSave,decodeSave} from "./save"
import type {ClassId} from "./types"
function isolated(cls:ClassId){
 const w=createWorld(cls,12,true);enterFloor(w,1);const a=w.actors[0]!;w.actors=[a];w.traps=[]
 a.x=w.player.x+1;a.z=w.player.z;a.homeX=a.x;a.homeZ=a.z;a.recover=100;a.hp=10000;a.maxHp=10000;a.dead=false;a.aggro=false
 w.aimX=a.x;w.aimZ=a.z;w.rng.next=()=>0.1;w.useHitstop=false
 return {w,a}
}
test("every shared and Vigile skill is executable and produces its intended category of effect",()=>{
 assert.equal(SKILLS.length,42)
 for(const s of SKILLS){
  const {w,a}=isolated(s.classId);const p=w.player;p.level=7;p.skillPoints=40;p.attrs={str:40,dex:40,int:40,vit:40,nrg:40}
  if(s.passive){spendSkill(w,s.id);assert.equal(p.ranks[s.id],1,s.id);spendSkill(w,s.id);assert.equal(p.ranks[s.id],1,s.id);continue}
  if(s.tags.length&&!derive(w).tags.some(t=>s.tags.includes(t))){const b=BASES.find(b=>b.slot==="weapon"&&b.tags.some(t=>s.tags.includes(t)));assert.ok(b,s.id);p.equip.weapon=makeStarter(b.id)}
  p.ranks[s.id]=3;p.bar.primary=s.id;p.hp=derive(w).maxHp/4;p.mana=derive(w).maxMana;p.stamina=100
  const hp=a.hp;castSkill(w,"primary")
  assert.ok((p.cds[s.id]??0)>0,s.id+" cooldown")
  if(s.delivery==="self"){assert.ok(p.shred||p.stealth>0||p.statuses.length>0||p.potions[0]===null,s.id+" self effect");continue}
  let effect=false
  for(let i=0;i<180;i++){step(w,1/60);if(a.hp<hp||toSave(w).floor?.actorStatuses[0]?.length){effect=true;break}}
  assert.ok(effect,s.id+" observable effect")
 }
})
test("forge shares native rarity progression, preserves base and prevents duplicate affix families",()=>{
 const w=createWorld("ashen",12,true);w.gold=500;w.essence=100
 const it=makeStarter("helm_iron");w.player.inv[0]=it
 assert.ok(forge(w,0,"promote"));assert.equal(w.player.inv[0]?.rarity,"magic")
 assert.ok(forge(w,0,"promote"));assert.equal(w.player.inv[0]?.rarity,"rare")
 const before=w.player.inv[0]!,gold=w.gold,essence=w.essence
 assert.equal(forge(w,0,"promote"),false);assert.equal(w.gold,gold);assert.equal(w.essence,essence)
 assert.ok(forge(w,0,"enchant",1));const after=w.player.inv[0]!
 assert.equal(after.baseId,it.baseId);assert.equal(after.iid,it.iid)
 assert.deepEqual(after.affixes.filter((_,i)=>i!==1),before.affixes.filter((_,i)=>i!==1))
 assert.equal(new Set(after.affixes.map(a=>AFFIX_MAP[a.id]!.family)).size,after.affixes.length)
})
test("death retry keeps pending loot and does not award the same enemy twice",()=>{
 const {w,a}=isolated("ashen");a.hp=1;castSkill(w,"primary")
 assert.ok(a.dead);assert.equal(w.metrics.kills,1);const id=a.id,xp=w.player.xp,level=w.player.level,loot=w.drops.length
 const saved=decodeSave(encodeSave(toSave(w)));assert.ok(saved);const restored=applySave(saved)
 restartFloor(restored);const second=restored.actors.find(x=>x.id===id)!;assert.ok(second)
 second.x=restored.player.x+1;second.z=restored.player.z;second.hp=1;restored.aimX=second.x;restored.aimZ=second.z;restored.player.cds={};restored.rng.next=()=>0.1
 castSkill(restored,"primary");assert.ok(second.dead)
 assert.equal(restored.metrics.kills,1);assert.equal(restored.player.xp,xp);assert.equal(restored.player.level,level);assert.equal(restored.drops.length,loot)
})
