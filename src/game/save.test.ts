import assert from "node:assert/strict"
import test from "node:test"
import { checksum, encodeSave, decodeSave } from "./save"
import { createWorld, enterFloor, toSave } from "./world"

test("checksum is independent of object key order", () => {
  assert.equal(checksum({a:1,b:2}),checksum({b:2,a:1}))
  assert.notEqual(checksum({a:1,b:2}),checksum({a:1,b:3}))
})
test("save envelope round trips all classes and rejects corruption", () => {
  for (const id of ["ashen","lector","nightwire"] as const) {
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
