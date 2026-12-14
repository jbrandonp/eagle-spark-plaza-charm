import assert from "node:assert/strict"
import test from "node:test"
import { createWorld, enterFloor, restartFloor, toSave, applySave, step, interact, transferGold, resetSkills, requestSkill, clickAt, routeTiles } from "./world"
import { makeStarter } from "./loot"
import { generateValidated, buildFallback } from "./dungeon"
import { astar } from "./path"

test("each ordinary floor has one guardian and final floor one boss",()=>{
  for(let seed=1;seed<=50;seed++) for(let floor=1;floor<=4;floor++){
    const plan=generateValidated(floor,seed,floor===4?"mourning":null)
    assert.equal(plan.spawns.filter(s=>s.rank==="guardian").length,floor===4?0:1)
    assert.equal(plan.spawns.filter(s=>s.rank==="boss").length,floor===4?1:0)
  }
  const arena=buildFallback(4).rooms.find(r=>r.kind==="boss")!
  assert.ok(arena.w>=11&&arena.h>=11)
})
test("boss cannot attack player at the dungeon entrance",()=>{
  const w=createWorld("ashen",7)
  enterFloor(w,4)
  const boss=w.actors.find(a=>a.rank==="boss")!
  w.actors=[boss]
  for(let i=0;i<180;i++)step(w,1/60)
  assert.equal(w.locked,false)
  assert.equal(w.packets.length,0)
})
test("optional vow survives restart and save/load",()=>{
  const w=createWorld("lector",7)
  enterFloor(w,2,undefined,true)
  assert.equal(w.vow,true)
  restartFloor(w)
  assert.equal(w.vow,true)
  assert.equal(applySave(JSON.parse(JSON.stringify(toSave(w)))).vow,true)
})
test("navigation rejects invalid starts and finds a route around a wall",()=>{
  const tiles=Uint8Array.from([1,0,1,1,0,1,1,1,1])
  assert.deepEqual(astar(tiles,3,3,{tx:-1,tz:0},{tx:2,tz:0}),[])
  const route=astar(tiles,3,3,{tx:0,tz:0},{tx:2,tz:0})
  assert.equal(route.length,6)
})
test("click pickup preserves a full inventory and gold is independent",()=>{
  const w=createWorld("ashen",7)
  enterFloor(w,1)
  w.actors=[]
  const item=makeStarter("axe_crude")
  w.player.inv.fill(makeStarter("axe_crude"))
  w.drops.push({id:item.iid,x:w.player.x,z:w.player.z,item,gold:15})
  interact(w)
  assert.equal(w.gold,15)
  assert.equal(w.drops[0]?.item?.iid,item.iid)
  w.player.inv[0]=null
  interact(w)
  assert.ok(w.player.inv.some(entry => entry?.iid === item.iid))
})

test("run counters are local and survive a save",()=>{
  const w=createWorld("ashen",7)
  enterFloor(w,1)
  w.actors=[]
  for(let i=0;i<60;i++)step(w,1/60)
  w.drops.push({id:"test-gold",x:w.player.x,z:w.player.z,item:null,gold:10})
  step(w,1/60)
  assert.ok(w.metrics.activeSeconds>=1)
  assert.equal(w.metrics.goldCollected,10)
  const restored=applySave(JSON.parse(JSON.stringify(toSave(w))))
  assert.deepEqual(restored.metrics,w.metrics)
})

test("protected gold survives death and rejects invalid transfers",()=>{
 const w=createWorld("ashen",7);w.gold=100
 assert.ok(transferGold(w,60,true));assert.equal(w.stashGold,60)
 assert.equal(transferGold(w,100,true),false)
 enterFloor(w,1);restartFloor(w)
 assert.equal(w.stashGold,60);assert.equal(w.gold,36)
})
test("early respec restores spent skill points without duplication",()=>{
 const w=createWorld("lector",7);w.player.level=4;w.player.skillPoints=0
 w.player.ranks.lector_frost=3
 assert.ok(resetSkills(w));assert.equal(w.player.skillPoints,3)
 assert.equal(w.player.ranks.lector_frost,undefined)
 assert.ok(resetSkills(w));assert.equal(w.player.skillPoints,3)
})
test("accessibility thickness does not change ability radius",()=>{
 const a=createWorld("lector",7),b=createWorld("lector",7)
 for(const w of [a,b]){enterFloor(w,1);w.actors=[];w.aimX=w.player.x;w.aimZ=w.player.z}
 b.thick=true
 requestSkill(a,"primary");requestSkill(b,"primary");step(a,1/60);step(b,1/60)
 assert.ok(a.zones.length);assert.equal(a.zones[0]?.r,b.zones[0]?.r)
})
test("dodge recovery blocks immediate repeat and buffer expires",()=>{
 const w=createWorld("ashen",7);enterFloor(w,1);w.actors=[]
 w.edge.add("Space");step(w,1/60)
 assert.equal(w.metrics.dodges,1)
 for(let i=0;i<20;i++)step(w,1/60)
 w.edge.add("Space");step(w,1/60)
 assert.equal(w.metrics.dodges,1)
 for(let i=0;i<12;i++)step(w,1/60)
 assert.equal(w.metrics.dodges,1)
})

test("lore discovery is optional, unique and survives a save",()=>{
 const w=createWorld("ashen",7);enterFloor(w,1);w.actors=[]
 const l=w.loreNodes[0]!
 w.player.x=l.x;w.player.z=l.z;interact(w)
 assert.equal(w.overlay,"lore");assert.ok(w.loreSeen.includes(l.id))
 const restored=applySave(JSON.parse(JSON.stringify(toSave(w))))
 assert.deepEqual(restored.loreSeen,w.loreSeen)
 restored.overlay="none";interact(restored)
 assert.equal(restored.loreSeen.length,1)
})

test("click movement follows a right-angle corridor instead of wedging at the inside corner",()=>{
 const w=createWorld("ashen",12)
 w.mapW=7;w.mapH=7;w.tiles=new Uint8Array(49);w.revealed=new Uint8Array(49)
 for(const [x,z] of [[1,1],[2,1],[3,1],[3,2],[3,3],[4,3],[5,3]])w.tiles[z*7+x]=1
 w.player.x=3;w.player.z=3;w.dest={x:11,z:7}
 for(let i=0;i<900;i++)step(w,1/60)
 assert.ok(Math.hypot(w.player.x-11,w.player.z-7)<.3,JSON.stringify([w.player.x,w.player.z]))
})
test("an uncollectable potion does not block the exit interaction",()=>{
 const w=createWorld("ashen",12,true);enterFloor(w,1);w.actors=[];w.objectiveDead=true;w.player.x=w.stairs.x;w.player.z=w.stairs.z
 w.chests=[];w.shrine=null;w.cracked=null;w.loreNodes=[];w.drops=[{id:"pot",x:w.player.x,z:w.player.z,item:makeStarter("potion_hp"),gold:0}]
 assert.deepEqual(w.player.potions,["hp","mana"]);interact(w)
 assert.equal(w.overlay,"descent")
})

test("completed stairs remain usable when a shrine overlaps the exit",()=>{
 const w=createWorld("ashen",12,true);enterFloor(w,1);w.actors=[];w.objectiveDead=true;w.player.x=w.stairs.x;w.player.z=w.stairs.z
 w.chests=[];w.drops=[];w.shrine={x:w.stairs.x,z:w.stairs.z,id:"ash",used:false}
 interact(w);assert.equal(w.overlay,"descent");assert.equal(w.shrine.used,false)
})
test("legacy large finite facing does not lock the simulation",()=>{
 const w=createWorld("ashen",12);w.player.facing=1e100;w.keys.add("KeyD")
 step(w,1/60);assert.ok(Math.abs(w.player.facing)<=Math.PI)
})

test("clicking collectible loot uses interaction reach instead of requiring its exact wall-adjacent point",()=>{
 const w=createWorld("ashen",12,true);enterFloor(w,1);w.actors=[];w.traps=[]
 w.mapW=7;w.mapH=7;w.tiles=new Uint8Array(49);w.revealed=new Uint8Array(49)
 for(const [x,z] of [[1,1],[2,1],[3,1]])w.tiles[z*7+x]=1
 w.player.x=3;w.player.z=3;w.drops=[{id:"edge",x:4.7,z:2.1,item:null,gold:17}]
 const gold=w.gold;w.aimX=4.7;w.aimZ=2.1;clickAt(w,0)
 for(let i=0;i<180;i++)step(w,1/60)
 assert.equal(w.gold,gold+17);assert.equal(w.drops.length,0)
})
test("arena path uses an interior detour rather than crossing its sealed boundary",()=>{
 const w=createWorld("ashen",12,true);enterFloor(w,1);w.actors=[];w.traps=[]
 w.mapW=9;w.mapH=9;w.tiles=new Uint8Array(81);w.revealed=new Uint8Array(81)
 for(const [x,z] of [[2,2],[3,2],[4,2],[5,2],[6,2],[2,3],[6,3],[2,4],[6,4],[2,5],[3,5],[4,5],[5,5],[6,5],[2,1],[3,1],[4,1],[5,1],[6,1]])w.tiles[z*9+x]=1
 w.arena={x:4,z:4,w:10,h:8};w.locked=true;w.player.x=5;w.player.z=7;w.dest={x:13,z:7}
 assert.equal(routeTiles(w)[11],0);assert.equal(w.tiles[11],1)
 for(let i=0;i<1200;i++)step(w,1/60)
 assert.ok(Math.hypot(w.player.x-13,w.player.z-7)<.3,JSON.stringify([w.player.x,w.player.z]))
})
