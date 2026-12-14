import assert from "node:assert/strict"
import test from "node:test"
import {readFileSync} from "node:fs"
import {hitChance,mitigate,critChance} from "./combat"
import type {DamageType} from "./types"
const cases=JSON.parse(readFileSync("godot/data/combat_contract.json","utf8")) as {kind:string,args:(number|string)[],expected:number}[]
test("shared native/web combat contract",()=>{
  assert.ok(cases.length>=18)
  for(const {kind,args:a,expected} of cases){
    const actual=kind==="hit"?hitChance(Number(a[0]),Number(a[1])):kind==="crit"?critChance(Number(a[0]),Number(a[1])):kind==="mitigate"?mitigate(Number(a[0]),a[1] as DamageType,Number(a[2]),Number(a[3])):NaN
    assert.ok(Math.abs(actual-expected)<1e-8,JSON.stringify({kind,a,actual,expected}))
  }
})
