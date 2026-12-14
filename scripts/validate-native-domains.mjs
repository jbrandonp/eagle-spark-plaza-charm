import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
const read=n=>JSON.parse(readFileSync(new URL("../godot/data/"+n+".json",import.meta.url),"utf8"))
const base=read("campaign"),exp=read("expansion"),catalog=read("catalog"),classes=read("classes"),craft=read("crafting"),story=read("story"),design=read("design_v3")
const extra=read("native_classes"),skills=[...catalog.skills,...extra.skills]
const epilogue=read("epilogue")
const floors=[...read("floors"),...exp.floors,...epilogue.floors], enemies={...base.enemies,...exp.enemies,...epilogue.enemies}, chapters=[...story.chapters,...exp.chapters,...epilogue.chapters], lore=[...read("lore"),...exp.lore,...epilogue.lore]
const ids=(rows,label)=>{const a=rows.map(r=>r.id);assert.ok(a.every(x=>typeof x==="string"&&x.length));assert.equal(new Set(a).size,a.length,label+" duplicate ID");return new Set(a)}
const number=(v,min,max,label)=>assert.ok(Number.isFinite(v)&&v>=min&&v<=max,label)
ids(skills,"skill");
for(const s of extra.skills){assert.ok(Object.hasOwn(classes,s.classId)&&["arc","nova","zone","self","projectile"].includes(s.delivery));number(s.unlock,1,30,s.id);number(s.mana,0,100,s.id);number(s.stamina,0,100,s.id)}
for(const [id,starter] of Object.entries(extra.starter)){assert.ok(Object.hasOwn(classes,id)&&starter.length===2&&starter.every(k=>skills.some(s=>s.id===k&&s.classId===id&&s.unlock===1)))}
ids(floors,"floor");ids(lore,"lore");ids(craft.specializations,"specialization")
for(const [id,e] of Object.entries(enemies)){for(const k of ["hp","damage","armor","defense","speed","range","radius","windup","recovery","home"])number(e[k],0,100000,id+"."+k);assert.ok(e.hp>0&&e.speed>0&&e.windup>0,id);assert.ok(["physical","fire","cold","poison","shadow","arcane"].includes(e.type))}
for(const f of floors){assert.ok(f.foes.length>0&&f.foes.every(id=>Object.hasOwn(enemies,id))&&Object.hasOwn(enemies,f.guardian),f.id);assert.ok(f.rooms.length===2&&f.rooms.every(Number.isInteger)&&f.rooms[0]>=4&&f.rooms[1]<=9&&f.rooms[0]<=f.rooms[1],f.id)}
assert.deepEqual(chapters.map(c=>c.floor),floors.map((_,i)=>i+1));for(const c of chapters)for(const k of ["title","objective","intro","after","hint"])assert.ok(typeof c[k]==="string"&&c[k].trim(),k)
for(const l of lore){assert.ok(Number.isInteger(l.floor)&&l.floor>=1&&l.floor<=floors.length);assert.ok(l.title&&l.body)}
for(const s of craft.specializations){assert.ok(Object.hasOwn(classes,s.classId)&&skills.some(k=>k.classId===s.classId&&k.tree===s.tree),s.id);number(s.price,0,100000,s.id);number(s.unlock,1,30,s.id)}
for(const [rank,w] of Object.entries(design.rarity.weights)){assert.ok(w.length===5&&w.every(x=>Number.isFinite(x)&&x>=0)&&w.reduce((a,b)=>a+b,0)>0,rank)}
assert.ok(Number.isInteger(exp.endgame.maximumTier)&&exp.endgame.maximumTier>0&&exp.endgame.maximumTier<=100);assert.ok(exp.endgame.start>=1&&exp.endgame.start<=floors.length)
console.log("Native cross-domain references valid:",floors.length,"floors,",Object.keys(enemies).length,"enemies,",chapters.length,"chapters,",lore.length,"lore entries")
