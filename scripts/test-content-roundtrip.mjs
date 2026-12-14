import { mkdtempSync, cpSync, readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { resolve } from "node:path"
import { spawnSync } from "node:child_process"
import assert from "node:assert/strict"
const root=resolve(import.meta.dirname,".."),temp=mkdtempSync(resolve(tmpdir(),"abyss-catalog-"))
try{
 mkdirSync(resolve(temp,"src/game"),{recursive:true})
 cpSync(resolve(root,"src/game/data.ts"),resolve(temp,"src/game/data.ts"))
 cpSync(resolve(root,"godot/data"),resolve(temp,"godot/data"),{recursive:true})
 const catalog=resolve(temp,"godot/data/catalog.json"),src=resolve(temp,"src/game/data.ts"),draftPath=resolve(temp,"draft.json")
 const before=readFileSync(src,"utf8"),base=JSON.parse(readFileSync(catalog,"utf8"))
 const run=draft=>{
   writeFileSync(draftPath,JSON.stringify(draft))
   return spawnSync(process.execPath,[resolve(root,"scripts/apply-catalog-draft.mjs"),draftPath],{env:{...process.env,ABYSS_CONTENT_ROOT:temp},encoding:"utf8"})
 }
 assert.equal(run(base).status,0)
 assert.equal(readFileSync(src,"utf8"),before)
 const edited=structuredClone(base)
 edited.skills.find(s=>s.id==="ashen_shatter").cooldown=3.1
 edited.affixes.find(s=>s.id==="hp").tiers[0][1]=11
 edited.bases.find(s=>s.id==="ring_iron").name="Anneau de test"
 const applied=run(edited);assert.equal(applied.status,0,applied.stdout+"\n"+applied.stderr)
 const result=JSON.parse(readFileSync(catalog,"utf8"))
 assert.equal(result.skills.find(s=>s.id==="ashen_shatter").cooldown,3.1)
 assert.equal(result.affixes.find(s=>s.id==="hp").tiers[0][1],11)
 assert.equal(result.bases.find(s=>s.id==="ring_iron").name,"Anneau de test")
 const saved=readFileSync(src,"utf8"),bad=structuredClone(result)
 bad.skills[0].cooldown=-1
 assert.notEqual(run(bad).status,0)
 assert.equal(readFileSync(src,"utf8"),saved)
 console.log("Content workbench roundtrip: unchanged source, three edits, invalid draft rollback verified.")
}finally{rmSync(temp,{recursive:true,force:true})}
