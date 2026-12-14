import assert from "node:assert/strict"
import test from "node:test"
import { generateValidated } from "./dungeon"
import { floorMutator } from "./design"
import { rollRarity,rollItem } from "./loot"
import { makeRng,hashTiles } from "./rng"
import { AFFIX_MAP,FLOORS } from "./data"
import { createWorld,enterFloor,step,toSave,applySave,requestSkill,interact } from "./world"
import { encodeSave,decodeSave } from "./save"
import { parseSettings } from "./settings"

test("2500 real-mutator floor plans across all ten floors preserve topology and mandatory objectives",()=>{
 let fallback=0; const byFloor=Array(10).fill(0) as number[]
 for(let seed=1;seed<=250;seed++)for(let floor=1;floor<=10;floor++){
  const p=generateValidated(floor,seed,floorMutator(seed,floor))
  if(p.fallback){fallback++;byFloor[floor-1]=(byFloor[floor-1]??0)+1}
  assert.equal(p.width,48);assert.equal(p.height,48)
  const open=(i:number)=>p.tiles[i]===1||p.tiles[i]===3
  const start=p.start.tz*p.width+p.start.tx
  const seen=new Set([start]);const queue=[start]
  for(let n=0;n<queue.length;n++){const k=queue[n]!,x=k%p.width,z=Math.floor(k/p.width)
   for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]] as const){const nx=x+dx,nz=z+dz;if(nx<0||nz<0||nx>=p.width||nz>=p.height)continue;const q=nz*p.width+nx;if(open(q)&&!seen.has(q)){seen.add(q);queue.push(q)}}
  }
  assert.equal(seen.size,p.tiles.filter((_,i)=>open(i)).length)
  assert.ok(seen.has(p.boss.tz*p.width+p.boss.tx))
  assert.equal(p.spawns.filter(s=>s.rank==="guardian").length,FLOORS[floor-1]!.boss?0:1)
  assert.equal(p.spawns.filter(s=>s.rank==="boss").length,FLOORS[floor-1]!.boss?1:0)
  assert.ok(p.spawns.length<=40)
  for(const s of p.spawns){assert.equal(p.tiles[s.tz*p.width+s.tx],1);assert.ok(Math.abs(s.tx-p.start.tx)>1||Math.abs(s.tz-p.start.tz)>1)}
 }
 console.log("QA floor sample:",JSON.stringify({plans:2500,fallback,byFloor,fallbackRate:fallback/2500}))
})
test("20000 seeded boss rarity rolls improve quality without early legendaries",()=>{
 const rng1=makeRng(72),rng2=makeRng(72),rng3=makeRng(72);let low=0,high=0
 for(let i=0;i<10000;i++){if(rollRarity(rng1,"boss",0)==="legendary")low++;if(rollRarity(rng2,"boss",150)==="legendary")high++;assert.notEqual(rollRarity(rng3,"guardian",150),"legendary")}
 assert.ok(low>350&&low<650);assert.ok(high>low)
 console.log("QA boss legendary rates:",JSON.stringify({rollsPerGroup:10000,base:low/10000,boosted:high/10000}))
})
test("epic and rare rolls never duplicate affix families",()=>{
 const rng=makeRng(8)
 for(let i=0;i<2000;i++){
  const item=rollItem(rng,1+i%15,i%2?"rare":"epic")
  const families=item.affixes.map(a=>AFFIX_MAP[a.id]!.family)
  assert.equal(new Set(families).size,families.length)
 }
})
test("all classes run all floors and round-trip real save envelopes",()=>{
 for(const classId of ["ashen","lector","nightwire","vigile"] as const)for(let floor=1;floor<=10;floor++){
  const w=createWorld(classId,47,true);enterFloor(w,floor,undefined,floor%2===0)
  for(let i=0;i<120;i++){if(i%30===0)requestSkill(w,"primary");step(w,1/60)}
  const encoded=encodeSave(toSave(w));const decoded=decodeSave(encoded);assert.ok(decoded)
  const restored=applySave(decoded)
  assert.equal(hashTiles(restored.tiles),hashTiles(w.tiles));assert.deepEqual(restored.loreSeen,w.loreSeen);assert.equal(restored.vow,w.vow)
  assert.equal(restored.player.hp,w.player.hp)
 }
})
test("invalid settings are rejected or clamped",()=>{
 assert.equal(parseSettings('{"volume":99,"music":"yes"}').volume,1)
 assert.equal(parseSettings('{"music":"yes"}').music,false)
 assert.equal(parseSettings("{").sfx,true)
})
test("final exit requires explicit confirmation before leaving treasure",()=>{
 const w=createWorld("ashen",7);enterFloor(w,4);w.actors=[];w.objectiveDead=true
 w.chests=[{x:w.stairs.x+5,z:w.stairs.z,opened:false,kind:"boss"}]
 w.player.x=w.stairs.x;w.player.z=w.stairs.z
 interact(w);assert.equal(w.mode,"play");assert.equal(w.exitWarning,true)
 interact(w);assert.equal(w.mode,"win")
})
