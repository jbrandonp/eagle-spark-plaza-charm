import assert from "node:assert/strict"
import test from "node:test"
import {readFileSync} from "node:fs"
import {validCheckpoint,restoreCheckpoint,exportCheckpoint,importCheckpoint} from "./portable"
import {createWorld} from "./world"
test("shared checkpoint fixture, integrity, item transfer and respec",async()=>{
 const p=JSON.parse(readFileSync("godot/data/portable_fixture.json","utf8"))
 assert.ok(validCheckpoint(p));const w=restoreCheckpoint(p)
 assert.equal(w.floorIndex,5);assert.equal(w.classId,"vigile");assert.equal(w.player.unspent,30);assert.equal(w.stashGold,250);assert.equal(w.specialization,"vigile_bastion");assert.equal(w.player.equip.weapon?.baseId,"mace_bell")
 const raw=await exportCheckpoint(w);assert.ok(raw);const next=await importCheckpoint(raw);assert.equal(next?.floorIndex,5);assert.equal(next?.player.level,7)
 assert.equal(await importCheckpoint(raw.replace("Vigile","x").replace("vigile","wrong")),null)
 w.actors[0]!.hp-=1;assert.equal(await exportCheckpoint(w),null)
 const invalid={...p,tier:21};assert.equal(validCheckpoint(invalid),false)
 const fresh=createWorld("ashen",1,true);assert.ok(await exportCheckpoint(fresh))
})
