import assert from "node:assert/strict"
import test from "node:test"
import { hitChance, mitigate } from "./combat"
import { xpToNext } from "./data"
import { generateValidated } from "./dungeon"
import { hashTiles } from "./rng"

test("armor ignores fire and floors at 1", () => {
  assert.ok(Math.abs(mitigate(100, "physical", 20, 0) - 100 * (100 / 120)) < 1e-6)
  assert.equal(mitigate(100, "fire", 500, 0.5), 50)
  assert.equal(mitigate(100, "fire", 0, -0.2), 120)
  assert.equal(mitigate(0, "physical", 0, 0), 0)
  assert.equal(mitigate(0.2, "physical", 0, 0), 1)
})

test("hit chance example", () => {
  const hit = hitChance(70, 10)
  assert.ok(Math.abs(hit - (0.5 + 60 / 180)) < 1e-4)
})

test("xp table", () => {
  assert.equal(xpToNext(1), 40)
  assert.equal(xpToNext(2), 129)
  assert.equal(xpToNext(5), 617)
  assert.equal(xpToNext(10), 2004)
  assert.equal(xpToNext(20), 6513)
})

test("dungeons connect", () => {
  for (const seed of [1, 7, 42, 26041996]) {
    for (const floor of [1, 2, 3, 4]) {
      const a = generateValidated(floor, seed, floor === 4 ? "mourning" : null)
      const b = generateValidated(floor, seed, floor === 4 ? "mourning" : null)
      assert.equal(a.ok, true)
      assert.equal(hashTiles(a.tiles), hashTiles(b.tiles))
      assert.ok(a.spawns.length > 0)
      assert.ok(a.spawns.length <= 40)
      assert.notEqual(a.start.tx + ":" + a.start.tz, a.boss.tx + ":" + a.boss.tz)
    }
  }
  const one = generateValidated(1, 1, null)
  assert.equal(hashTiles(one.tiles), hashTiles(one.tiles))
})
