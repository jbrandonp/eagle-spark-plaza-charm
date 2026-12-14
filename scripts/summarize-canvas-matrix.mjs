import {readFileSync,readdirSync,writeFileSync,mkdirSync,appendFileSync} from "node:fs"
import {join} from "node:path"
const mode=process.argv[2]
if(!["campaign","endgame"].includes(mode))throw Error("Expected campaign or endgame")
const root=process.argv[3]??"matrix-results"
const classes=["ashen","lector","nightwire","vigile"],seeds=[12,99],builds=mode==="endgame"?[0,1,2]:[-1]
const specs=JSON.parse(readFileSync("godot/data/crafting.json","utf8")).specializations
const expected=new Map()
for(const cls of classes)for(const build of builds)for(const seed of seeds)expected.set([cls,build,seed].join(":"),{class:cls,build,seed})
const received=new Map(),errors=[]
function visit(dir){
 for(const e of readdirSync(dir,{withFileTypes:true})){
  const path=join(dir,e.name)
  if(e.isDirectory())visit(path)
  else if(e.name==="canvas-playtests.json"){
   try{
    const doc=JSON.parse(readFileSync(path,"utf8"))
    if(doc.schema!==1||doc.attempts!==1||!Array.isArray(doc.rows)||doc.rows.length!==1)throw Error("Invalid artifact schema")
    const row=doc.rows[0],key=[row.class,row.build,row.seed].join(":")
    if(!expected.has(key)||received.has(key)||row.goal!==(mode==="endgame"?20:0)||!Number.isInteger(row.highestTier)||row.highestTier<0||row.highestTier>20||!Number.isInteger(row.deaths)||row.deaths<0||typeof row.outcome!=="string")throw Error("Unexpected or duplicate result "+key)
    const specialization=mode==="endgame"?specs.filter(s=>s.classId===row.class)[row.build].id:null
    const won=row.outcome==="win"&&row.maxFloor===10&&(mode==="campaign"||row.highestTier===20&&row.specialization===specialization)
    received.set(key,{...row,expectedSpecialization:specialization,qualified:won})
   }catch(e){errors.push(path+": "+e.message)}
  }
 }
}
try{visit(root)}catch(e){errors.push(String(e))}
const rows=[...expected].map(([key,row])=>received.get(key)??{...row,outcome:"missing",qualified:false})
const qualified=rows.filter(r=>r.qualified).length,missing=rows.filter(r=>r.outcome==="missing").length
const counts=Object.fromEntries(classes.map(c=>[c,{qualified:rows.filter(r=>r.class===c&&r.qualified).length,total:rows.filter(r=>r.class===c).length}]))
const report={schema:1,mode,revision:process.env.GITHUB_SHA??null,qualified,expected:expected.size,missing,errors,counts,rows}
mkdirSync("qa-artifacts",{recursive:true});writeFileSync("qa-artifacts/canvas-matrix.json",JSON.stringify(report,null,2))
const lines=["## Canvas "+mode+" — "+qualified+"/"+expected.size+" qualified","", "An endgame success requires completion of the ten-floor campaign, tier 20, and the intended specialization. Automated play is not human acceptance.","","| Class | Build | Seed | Specialization | Tier | Deaths | Outcome | Qualified |","|---|---:|---:|---|---:|---:|---|---|",...rows.map(r=>`| ${r.class} | ${r.build} | ${r.seed} | ${r.specialization||"—"} | ${r.highestTier??"—"} | ${r.deaths??"—"} | ${r.outcome} | ${r.qualified?"yes":"no"} |`),"",...errors]
const md=lines.join("\n")+"\n";writeFileSync("qa-artifacts/canvas-matrix.md",md);if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,md)
console.log("CANVAS_QUALIFICATION",JSON.stringify({mode,qualified,expected:expected.size,missing,errors,counts}))
console.log("CANVAS_NONQUALIFYING",JSON.stringify(rows.filter(r=>!r.qualified).map(r=>({class:r.class,build:r.build,seed:r.seed,specialization:r.specialization,expectedSpecialization:r.expectedSpecialization,highestTier:r.highestTier,floor:r.floor,deaths:r.deaths,outcome:r.outcome,lastLog:r.lastLog}))))
if(missing||errors.length||(mode==="campaign"&&qualified!==expected.size))process.exitCode=1
