import assert from "node:assert/strict"
import test from "node:test"
import { createWorld, enterFloor, restartFloor, toSave, applySave, step, interact } from "./world"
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
