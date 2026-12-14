import { readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { spawnSync } from "node:child_process"
const root=resolve(import.meta.dirname,"..")
const dataPath=resolve(root,"src/game/data.ts"), catalogPath=resolve(root,"godot/data/catalog.json")
const original=readFileSync(dataPath,"utf8"),oldCatalog=readFileSync(catalogPath,"utf8")
const draft=JSON.parse(readFileSync(resolve(root,"godot/tools/catalog.draft.json"),"utf8"))
const baseline=JSON.parse(oldCatalog)
function assert(ok,msg){if(!ok)throw new Error(msg)}
for(const key of ["bases","affixes","uniques","skills"]){
  assert(Array.isArray(draft[key])&&draft[key].length===baseline[key].length,key+" count must remain stable in this editor")
  assert(draft[key].every((r,i)=>r.id===baseline[key][i].id),key+" identifiers/order are immutable in this pass")
}
const literal=r=>"{ id: "+JSON.stringify(r.id)+", "+Object.entries(r).filter(([k])=>k!=="id").map(([k,v])=>JSON.stringify(k)+": "+JSON.stringify(v)).join(", ")+" }"
const fullStatus=s=>s?{dps:0,slow:0,taken:0,armor:0,dmg:0,as:0,move:0,stun:0,fear:0,...s}:null
const skillLine=s=>{const {unlock,maxRank,...row}=s;row.status=fullStatus(row.status);row.buff=fullStatus(row.buff);return "  skill("+literal(row)+"),"}
let src=original
function replaceRows(a,b,rows,isSkill=false){
 const start=src.indexOf(a),end=src.indexOf(b,start+a.length)
 assert(start>=0&&end>start,"source marker "+a)
 const segment=src.slice(start,end)
 const pattern=isSkill?/^\s*skill\(.*\),\s*$/gm:/^\s*\{ id:.*\},\s*$/gm
 const matches=[...segment.matchAll(pattern)]
 assert(matches.length===rows.length,"source row count "+a)
 let i=0
 const updated=segment.replace(pattern,()=>isSkill?skillLine(rows[i++]):"  "+literal(rows[i++])+",")
 src=src.slice(0,start)+updated+src.slice(end)
}
replaceRows("export const BASES","const T =",draft.bases)
replaceRows("export const AFFIXES","export const UNIQUES",draft.affixes)
replaceRows("export const UNIQUES","export function skill",draft.uniques)
replaceRows("export const SKILLS","export const SKILL_MAP",draft.skills,true)
try{
 writeFileSync(dataPath,src)
 const check=spawnSync(process.execPath,[resolve(root,"scripts/native-content.mjs"),"--export"],{cwd:root,stdio:"inherit"})
 assert(check.status===0,"catalog export failed")
 const generated=JSON.parse(readFileSync(catalogPath,"utf8"))
 assert(generated.skills.length===draft.skills.length,"roundtrip skill count")
 console.log("Draft applied; run npm test, build and typecheck before commit.")
}catch(e){writeFileSync(dataPath,original);writeFileSync(catalogPath,oldCatalog);throw e}
