import assert from "node:assert/strict"
import test from "node:test"
import { hitChance, mitigate } from "./combat"
import { xpToNext } from "./data"
import { generateValidated } from "./dungeon"
import { hashTiles, makeRng, fnv1a32 } from "./rng"
import { rollItem, reserveItemIds, makeStarter, rollRarity } from "./loot"
import { AFFIX_MAP } from "./data"
import { applySave, createWorld, enterFloor, restartFloor, toSave, descend, interact, nextDescent, step, spendSkill, derive } from "./world"
import { basicReward, floorMutator } from "./design"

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
  for (const seed of [...Array.from({ length: 49 }, (_, i) => i + 1), 26041996]) {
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

test("epic affixes use the next available tier", () => {
  const item = rollItem(makeRng(42), 2, "epic")
  assert.equal(item.affixes.length, 4)
  for (const affix of item.affixes) {
    const tiers = AFFIX_MAP[affix.id]!.tiers
    const [min, max] = tiers[Math.min(1, tiers.length - 1)]!
    assert.ok(affix.value >= min && affix.value <= max)
  }
})

test("zero-weight rarity is never chosen even at RNG zero", () => {
  const rng = { ...makeRng(1), next: () => 0 }
  assert.equal(rollRarity(rng, "boss", 0), "magic")
})

test("legacy item identifiers cannot collide with new drops", () => {
  const old = { ...makeStarter("axe_crude"), iid: "itzzzz" }
  reserveItemIds([old])
  assert.ok(Number.parseInt(makeStarter("axe_crude").iid.slice(2), 36) > Number.parseInt(old.iid.slice(2), 36))
})

test("restart preserves floor mutator and charges ten percent", () => {
  const w = createWorld("ashen", 42)
  enterFloor(w, 2)
  const mutator = w.mutator
  const hash = hashTiles(w.tiles)
  w.gold = 101
  restartFloor(w)
  assert.equal(w.gold, 90)
  assert.equal(w.mutator, mutator)
  assert.equal(hashTiles(w.tiles), hash)
})

test("checkpoint restores resources, map identity, RNG and stash gold for all classes", () => {
  for (const classId of ["ashen", "lector", "nightwire"] as const) {
    const w = createWorld(classId, 42)
    enterFloor(w, 3)
    w.player.hp = 5
    w.player.mana = 2
    w.player.stamina = 23
    w.stashGold = 71
    w.dropN = 9
    const restored = applySave(JSON.parse(JSON.stringify(toSave(w))))
    assert.equal(restored.mutator, w.mutator)
    assert.equal(hashTiles(restored.tiles), hashTiles(w.tiles))
    assert.equal(restored.player.hp, 5)
    assert.equal(restored.player.mana, 2)
    assert.equal(restored.player.stamina, 23)
    assert.equal(restored.rng.next(), w.rng.next())
    assert.equal(restored.stashGold, 71)
    assert.equal(restored.dropN, 9)
  }
})

test("snapshot retains defeated enemies, opened chests and explored tiles", () => {
  const w = createWorld("ashen", 42)
  enterFloor(w, 2)
  w.actors[0]!.dead = true
  w.actors[0]!.hp = 0
  if (w.chests[0]) w.chests[0].opened = true
  w.revealed.fill(1)
  const restored = applySave(JSON.parse(JSON.stringify(toSave(w))))
  assert.equal(restored.actors[0]!.dead, true)
  assert.deepEqual(restored.chests, w.chests)
  assert.deepEqual(restored.revealed, w.revealed)
})

test("RNG can restore the zero state exactly", () => {
  assert.equal(makeRng(0, true).state(), 0)
  assert.equal(makeRng(0, true).next(), 1013904223 / 4294967296)
})

test("loot seed fixture is stable across versions", () => {
  assert.equal(fnv1a32("1:1:0:1:0:0"), 2477061190)
})

test("class traits reward actual hits, not misses", () => {
  assert.deepEqual(basicReward("ashen", true, false), {stamina:4,mana:0})
  assert.deepEqual(basicReward("lector", true, false), {stamina:0,mana:6})
  assert.deepEqual(basicReward("nightwire", true, true), {stamina:5,mana:0})
  assert.deepEqual(basicReward("nightwire", false, true), {stamina:0,mana:0})
})
test("mutators depend on seed and cannot repeat", () => {
  for (let seed=1;seed<=50;seed++) {
    assert.equal(floorMutator(seed,1),null)
    assert.notEqual(floorMutator(seed,2),floorMutator(seed,3))
    assert.equal(floorMutator(seed,4),"mourning")
  }
})
test("descent preview is enforced and uses its announced mutator", () => {
  const w=createWorld("ashen",42)
  w.player.x=w.townGate.x; w.player.z=w.townGate.z
  interact(w)
  assert.equal(w.overlay,"descent")
  assert.equal(w.floorIndex,0)
  const next=nextDescent(w)
  descend(w)
  assert.equal(w.floorIndex,next?.index)
  assert.equal(w.mutator,next?.mutator)
})
test("click movement continues beyond the first frame", () => {
  const w=createWorld("ashen",1)
  const x=w.player.x
  w.dest={x:x+2,z:w.player.z}
  for(let i=0;i<20;i++) step(w,1/60)
  assert.ok(w.player.x-x>0.5)
})
test("skill unlock gates and inactive equipment are respected", () => {
  const w=createWorld("ashen",1)
  w.player.skillPoints=2
  spendSkill(w,"ashen_execute")
  assert.equal(w.player.ranks.ashen_execute,undefined)
  const weapon=makeStarter("axe_grave")
  weapon.affixes=[{id:"str",value:5}]
  w.player.equip.weapon=weapon
  assert.equal(derive(w).str,w.player.attrs.str)
  assert.deepEqual(derive(w).tags,["unarmed"])
})
test("combined gold and equipment drop does not destroy equipment", () => {
  const w=createWorld("ashen",1)
  enterFloor(w,1)
  const item=makeStarter("axe_crude")
  w.drops.push({id:item.iid,x:w.player.x,z:w.player.z,gold:40,item})
  step(w,1/60)
  assert.equal(w.gold,40)
  assert.equal(w.drops[0]?.item?.iid,item.iid)
  interact(w)
  assert.ok(w.player.inv.some(i=>i?.iid===item.iid))
})
