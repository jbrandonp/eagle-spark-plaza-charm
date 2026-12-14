import { readFileSync, writeFileSync, renameSync } from "node:fs"
import { resolve } from "node:path"
import { spawnSync } from "node:child_process"
import { isDeepStrictEqual } from "node:util"
const root=resolve(process.env.ABYSS_CONTENT_ROOT||resolve(import.meta.dirname,".."))
const dataPath=resolve(root,"src/game/data.ts"), catalogPath=resolve(root,"godot/data/catalog.json")
const original=readFileSync(dataPath,"utf8"),oldCatalog=readFileSync(catalogPath,"utf8")
const draft=JSON.parse(readFileSync(process.argv[2]||resolve(root,"godot/tools/catalog.draft.json"),"utf8"))
const baseline=JSON.parse(oldCatalog)
function assert(ok,msg){if(!ok)throw new Error(msg)}
assert(draft.version===baseline.version,"Catalog schema changed")
for(const key of ["bases","affixes","uniques","skills"]){
  assert(Array.isArray(draft[key])&&draft[key].length===baseline[key].length,key+" count must remain stable")
  assert(draft[key].every((r,i)=>r.id===baseline[key][i].id),key+" identifiers/order are immutable")
  for(let i=0;i<draft[key].length;i++){
    const a=draft[key][i],b=baseline[key][i]
    assert(isDeepStrictEqual(Object.keys(a).sort(),Object.keys(b).sort()),"Fields cannot be added or removed: "+a.id)
    for(const k of Object.keys(b)){
      assert(typeof a[k]===typeof b[k]&&Array.isArray(a[k])===Array.isArray(b[k])&&(a[k]===null)===(b[k]===null),"Field type "+a.id+"."+k)
      if(typeof a[k]==="number")assert(Number.isFinite(a[k])&&a[k]>=0&&a[k]<=1e5,"Invalid number "+a.id+"."+k)
    }
    if(key==="skills")for(const k of ["classId","tree","unlock","maxRank","passive"])assert(a[k]===b[k],"Immutable skill identity "+a.id+"."+k)
    if(key==="affixes")assert(a.stat===b.stat&&a.family===b.family&&a.kind===b.kind,"Immutable affix semantics "+a.id)
    if(key==="bases")assert(a.slot===b.slot,"Immutable slot "+a.id)
    if(key==="uniques")assert(a.baseId===b.baseId,"Immutable unique base "+a.id)
  }
}
const literal=r=>"{ id: "+JSON.stringify(r.id)+", "+Object.entries(r).filter(([k])=>k!=="id").map(([k,v])=>JSON.stringify(k)+": "+JSON.stringify(v)).join(", ")+" }"
const status=s=>s?{dps:0,slow:0,taken:0,armor:0,dmg:0,as:0,move:0,stun:0,fear:0,...s}:null
const skillLine=s=>{const {unlock,maxRank,...row}=s;row.status=status(row.status);row.buff=status(row.buff);return "  skill("+literal(row)+"),"}
let src=original,changed=0
function replaceRows(a,b,key,isSkill=false){
 const start=src.indexOf(a),end=src.indexOf(b,start+a.length)
 assert(start>=0&&end>start,"source marker "+a)
 const segment=src.slice(start,end)
 const pattern=isSkill?/^[ \t]*skill\(.*\),[ \t]*$/gm:/^[ \t]*\{ id:.*\},[ \t]*$/gm
 const matches=[...segment.matchAll(pattern)]
 assert(matches.length===draft[key].length,"source row count "+a)
 let i=0
 const updated=segment.replace(pattern,line=>{
   const index=i++,row=draft[key][index]
   if(isDeepStrictEqual(row,baseline[key][index]))return line
   changed++
   return isSkill?skillLine(row):"  "+literal(row)+","
 })
 src=src.slice(0,start)+updated+src.slice(end)
}
replaceRows("export const BASES","const T =","bases")
replaceRows("export const AFFIXES","export const UNIQUES","affixes")
replaceRows("export const UNIQUES","export function skill","uniques")
replaceRows("export const SKILLS","export const SKILL_MAP","skills",true)
if(changed===0){console.log("No changes");process.exit(0)}
const normalized=row=>{const r=structuredClone(row);if("status" in r)r.status=status(r.status);if("buff" in r)r.buff=status(r.buff);return r}
try{
 writeFileSync(dataPath,src)
 const check=spawnSync(process.execPath,[resolve(import.meta.dirname,"native-content.mjs"),"--export"],{cwd:root,env:{...process.env,ABYSS_CONTENT_ROOT:root},stdio:"inherit"})
 assert(check.status===0,"catalog export failed")
 const generated=JSON.parse(readFileSync(catalogPath,"utf8"))
 for(const key of ["bases","affixes","uniques","skills"])assert(isDeepStrictEqual(generated[key].map(normalized),draft[key].map(normalized)),"Roundtrip mismatch "+key)
 console.log("Applied "+changed+" changed rows; review and run build/typecheck.")
}catch(e){writeFileSync(dataPath,original);writeFileSync(catalogPath,oldCatalog);throw e}
