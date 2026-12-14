import assert from "node:assert/strict"
import test from "node:test"
import {CLASSES,FLOORS,SKILLS} from "./data"
import {generateValidated} from "./dungeon"
import {createWorld,enterFloor,enterTown,interact,descend,startChallenge,canStartTownChallenge,toSave,applySave,castSkill} from "./world"
import {encodeSave,decodeSave} from "./save"
test("four classes, 42 skills, six added floors have valid deterministic plans and save roundtrips",()=>{
 assert.equal(Object.keys(CLASSES).length,4);assert.equal(SKILLS.length,42);assert.equal(FLOORS.length,10)
 for(let floor=5;floor<=10;floor++)for(const seed of [12,99,42,1,7]){
  const p=generateValidated(floor,seed,null);assert.ok(p.ok);assert.ok(p.spawns.some(s=>s.enemyId===FLOORS[floor-1]!.guardian))
  const w=createWorld("vigile",seed,true);enterFloor(w,floor)
  const restored=applySave(decodeSave(encodeSave(toSave(w)))!);assert.equal(restored.floorIndex,floor);assert.equal(restored.campaignLength,10)
 }
})
test("extended progression and twenty-tier cap persist; original saves retain four floors",()=>{
 const w=createWorld("vigile",12,true);enterFloor(w,4);w.objectiveDead=true;w.player.x=w.stairs.x;w.player.z=w.stairs.z;interact(w);assert.equal(w.overlay,"descent");descend(w);assert.equal(w.floorIndex,5)
 enterFloor(w,10);w.objectiveDead=true;w.player.x=w.stairs.x;w.player.z=w.stairs.z;interact(w);assert.equal(w.mode,"win")
 const restored=applySave(decodeSave(encodeSave(toSave(w)))!);assert.equal(restored.mode,"win");assert.ok(startChallenge(restored));assert.equal(restored.floorIndex,7)
 for(let tier=1;tier<=20;tier++){assert.equal(restored.challengeTier,tier);enterFloor(restored,8);restored.objectiveDead=true;restored.player.x=restored.stairs.x;restored.player.z=restored.stairs.z;interact(restored);assert.equal(restored.mode,"win");assert.equal(restored.highestChallenge,tier);assert.equal(startChallenge(restored),tier<20)}
 assert.equal(restored.highestChallenge,20);assert.equal(applySave(decodeSave(encodeSave(toSave(restored)))!).highestChallenge,20)
 const classic=createWorld("ashen",1);assert.equal(classic.campaignLength,4);assert.equal(classic.cleared.length,5)
})
test("Vigile can use both starter skills",()=>{const w=createWorld("vigile",1,true);enterFloor(w,1);w.aimX=w.player.x+1;w.aimZ=w.player.z;castSkill(w,"primary");assert.ok((w.player.cds.vigile_rebuke??0)>0);const other=createWorld("vigile",2,true);enterFloor(other,1);other.aimX=other.player.x+1;other.aimZ=other.player.z;castSkill(other,"secondary");assert.ok((other.player.cds.vigile_lantern??0)>0)})

test("completed campaign and challenges can resume from town without replaying completed floors",()=>{
 const w=createWorld("vigile",12,true);assert.equal(canStartTownChallenge(w),false);w.cleared[10]=true;assert.ok(canStartTownChallenge(w));assert.ok(startChallenge(w));assert.equal(w.challengeTier,1);enterTown(w);assert.equal(canStartTownChallenge(w),false);w.highestChallenge=1;assert.ok(canStartTownChallenge(w));assert.ok(startChallenge(w));assert.equal(w.challengeTier,2);w.challengeTier=20;w.highestChallenge=20;enterTown(w);assert.equal(canStartTownChallenge(w),false)
})
