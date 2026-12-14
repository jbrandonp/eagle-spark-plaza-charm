import assert from "node:assert/strict"
import test from "node:test"
import {createWorld,enterFloor,toSave,applySave,derive} from "./world"
import {chooseContract,claimContract,inscribe,chooseSpecialization,salvage} from "./rpg"
import {encodeSave,decodeSave} from "./save"
import type {Item} from "./types"
test("set bonuses and specialization use only active pieces and persist",()=>{
 const w=createWorld("vigile",12,true);w.player.level=7;w.gold=500;w.essence=100
 const base=(id:string):Item=>({iid:id,baseId:id,ilvl:7,rarity:"rare",affixes:[{id:"hp",value:6},{id:"mana",value:4},{id:"resist_fire",value:8}],uniqueId:null})
 const slots=["helm","chest","gloves"] as const
 for(const [i,id] of ["helm_iron","chest_iron","gloves_hide"].entries()){w.player.inv[i]=base(id);assert.ok(inscribe(w,i,"ward"));w.player.equip[slots[i]!]=w.player.inv[i]!;w.player.inv[i]=null}
 assert.equal(derive(w).sets.ward,3);assert.equal(w.gold,290);assert.equal(w.essence,64)
 w.player.ranks.vigile_rebuke=3;assert.ok(chooseSpecialization(w,"vigile_bastion"));assert.equal(w.gold,210)
 const copy=applySave(decodeSave(encodeSave(toSave(w)))!);assert.equal(copy.specialization,"vigile_bastion");assert.equal(derive(copy).sets.ward,3)
 copy.player.inv[0]=base("boots_hide");assert.ok(salvage(copy,0));assert.equal(copy.essence,71)
})
test("contract can be claimed once and survives the save envelope",()=>{
 const w=createWorld("ashen",12,true);enterFloor(w,1);assert.ok(chooseContract(w,"hunter"));assert.equal(chooseContract(w,"pilgrim"),false)
 w.floorContract!.kills=Array.from({length:8},(_,i)=>"1:"+i);w.objectiveDead=true;assert.ok(claimContract(w));assert.equal(claimContract(w),false);assert.equal(w.essence,8)
 const copy=applySave(decodeSave(encodeSave(toSave(w)))!);assert.ok(copy.floorContract?.claimed);assert.equal(claimContract(copy),false)
})
