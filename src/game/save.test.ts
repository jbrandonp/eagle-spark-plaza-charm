import assert from "node:assert/strict"
import test from "node:test"
import { checksum, encodeSave, decodeSave } from "./save"
import { createWorld, enterFloor, toSave } from "./world"

test("checksum is independent of object key order", () => {
  assert.equal(checksum({a:1,b:2}),checksum({b:2,a:1}))
  assert.notEqual(checksum({a:1,b:2}),checksum({a:1,b:3}))
})
test("save envelope round trips all classes and rejects corruption", () => {
  for (const id of ["ashen","lector","nightwire","vigile"] as const) {
    const w = createWorld(id,42)
    enterFloor(w,2)
    const raw = encodeSave(toSave(w))
    assert.deepEqual(decodeSave(raw),JSON.parse(JSON.stringify(toSave(w))))
    const damaged = JSON.parse(raw)
    damaged.run.gold += 1
    assert.equal(decodeSave(JSON.stringify(damaged)),null)
  }
})
test("legacy saves are accepted only with valid structure", () => {
  const raw = JSON.stringify(toSave(createWorld("ashen",1)))
  assert.ok(decodeSave(raw))
  assert.equal(decodeSave('{"version":1}'),null)
  assert.equal(decodeSave("{"),null)
  const malformed=JSON.parse(raw)
  malformed.player.inv=[]
  assert.equal(decodeSave(JSON.stringify(malformed)),null)
})

test("corrupt saves with a valid checksum cannot inject unsafe status periods, illegal equipment or duplicate inventory",()=>{
 const w=createWorld("ashen",42,true);enterFloor(w,2);const original=JSON.parse(encodeSave(toSave(w))).run
 const mutations=[
  (s:any)=>{s.player.statuses=[{id:"burn",type:"fire",left:1,tick:1e-300,tickAcc:0,dps:1,slow:0,taken:0,armor:0,dmg:0,as:0,move:0,stun:0,fear:0}]},
  (s:any)=>{s.player.equip.helm=s.player.equip.weapon;s.player.equip.weapon=null},
  (s:any)=>{s.player.inv[0]=s.player.equip.weapon},
  (s:any)=>{s.player.equip.weapon.rarity="magic";s.player.equip.weapon.affixes=[{id:"hp",value:10000000}]},
  (s:any)=>{s.player.ranks.lector_ember=1},
  (s:any)=>{s.floor.actors[0].move=1e100},
  (s:any)=>{s.floor.actors.push({...s.floor.actors[0]});s.floor.actorStatuses.push([])},
  (s:any)=>{s.player.unspent=-1},
  (s:any)=>{s.player.equip.weapon.uniqueId="hem_thread"},
  (s:any)=>{s.player.equip.weapon.rarity="rare";s.player.equip.weapon.affixes=[{id:"hp",value:6},{id:"hp",value:7},{id:"mana",value:4}]}
 ]
 for(const mutate of mutations){const run=structuredClone(original);mutate(run);assert.equal(decodeSave(JSON.stringify({version:1,checksum:checksum(run),run})),null)}
 assert.ok(decodeSave(encodeSave(toSave(w))))
})
test("save snapshots and loaded worlds never share mutable inventory or actor state",()=>{
 const w=createWorld("vigile",12,true);enterFloor(w,3)
 const snap=toSave(w);const hp=snap.player.hp;const enemy=snap.floor!.actors[0]!.hp
 w.player.hp=1;w.actors[0]!.hp=1
 assert.equal(snap.player.hp,hp);assert.equal(snap.floor!.actors[0]!.hp,enemy)
})

test("a recomputed checksum cannot hide invalid arena geometry or out-of-map actor paths",()=>{
 const w=createWorld("ashen",42,true);enterFloor(w,4);const original=JSON.parse(encodeSave(toSave(w))).run
 const mutations=[
  (s:any)=>{s.floor.arena.x=1e100;s.floor.locked=true},
  (s:any)=>{s.floor.arena.w=-1},
  (s:any)=>{s.floor.locked=true;s.floor.arena=null},
  (s:any)=>{s.floor.actors[0].homeX=1e100},
  (s:any)=>{s.floor.actors[0].path=[{x:1e100,z:12}]},
  (s:any)=>{s.floor.drops=[{id:"bad",x:1e100,z:1,item:null,gold:1}]},
  (s:any)=>{s.player.x=-1},
  (s:any)=>{s.floor.cracked={tx:1e100,tz:0,hp:3}}
 ]
 for(const mutate of mutations){const run=structuredClone(original);mutate(run);assert.equal(decodeSave(JSON.stringify({version:1,checksum:checksum(run),run})),null)}
 assert.ok(decodeSave(encodeSave(toSave(w))))
})
