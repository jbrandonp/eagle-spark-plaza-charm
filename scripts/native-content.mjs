import { readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
const root=resolve(process.env.ABYSS_CONTENT_ROOT||resolve(import.meta.dirname,".."))
const read=p=>readFileSync(resolve(root,p),"utf8")
const src=read("src/game/data.ts")
const obj=s=>JSON.parse(s.replace(/([{,]\s*)([A-Za-z_]\w*)\s*:/g,'$1"$2":').replace(/,\s*([}\]])/g,"$1"))
const section=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)+a.length)).split("\n").filter(x=>x.trim().startsWith("{ id:"))
const bases=section("export const BASES","const T =").map(x=>obj(x.trim().replace(/,$/,"")))
const affixes=section("export const AFFIXES","export const UNIQUES").map(x=>obj(x.trim().replace(/,$/,"").replace(/T\((\d+), (\d+), (\d+), (\d+)\)/g,"[[$1,$2],[$3,$4]]")))
const uniques=section("export const UNIQUES","export function skill").map(x=>obj(x.trim().replace(/,$/,"")))
const defaults={tags:[],weaponScale:0,flat:null,stamina:0,mana:0,cooldown:1,range:2,arc:70,radius:2,speed:12,lifetime:1,tick:.5,delay:.35,pierce:0,count:1,spread:0,execute:false,backstab:false,isolated:false,pull:0,stealth:0,consumePotion:false,passive:"",status:null,buff:null}
const starter={ashen:["ashen_cleave","ashen_shout"],lector:["lector_ember","lector_bolt"],nightwire:["night_knife","night_cut"]}
const skills=src.slice(src.indexOf("export const SKILLS"),src.indexOf("export const SKILL_MAP")).split("\n").filter(x=>x.trim().startsWith("skill(")).map(x=>{let s=x.trim().slice(6).replace(/\),$/,"");s=s.replace(/no\("([^"]+)",\s*\{([^}]*)\}\)/g,(_,id,extra)=>'{ id: "'+id+'"'+(extra.trim()?", "+extra:"")+' }').replace(/\{\s*\.\.\.bleed,\s*dps:\s*4\s*\}/g,'{ id: "bleed", dps: 4 }').replace(/status:\s*(bleed|burn|poison)\b/g,(_,id)=>'status: { id: "'+id+'", dps: '+(id==="bleed"?2:3)+' }');return {...defaults,...obj(s)}})
for(const s of skills){s.unlock=starter[s.classId].includes(s.id)?1:[2,3,5,7][skills.filter(t=>t.classId===s.classId&&t.tree===s.tree).findIndex(t=>t.id===s.id)];s.maxRank=s.passive?1:5}
const catalog={version:1,source:"src/game/data.ts",bases,affixes,uniques,skills,starter}
function fail(x){throw new Error(x)}
for(const [name,rows] of Object.entries({bases,affixes,uniques,skills})){if(!rows.length||new Set(rows.map(r=>r.id)).size!==rows.length)fail("Duplicate or empty "+name)}
for(const s of skills){if(!starter[s.classId]||!["arc","nova","zone","self","projectile"].includes(s.delivery)||!Number.isInteger(s.unlock)||s.cooldown<0||s.mana<0||s.stamina<0)fail("Skill "+s.id)}
for(const u of uniques)if(!bases.some(b=>b.id===u.baseId))fail("Unique base "+u.id)
for(const [id,ids] of Object.entries(starter))for(const skill of ids)if(!skills.some(s=>s.id===skill&&s.classId===id&&s.unlock===1))fail("Starter "+skill)
for(const a of affixes)if(a.tiers.some(t=>t[0]>t[1]||t[0]<0))fail("Affix "+a.id)
const output=JSON.stringify(catalog,null,2)+"\n"
if(process.argv.includes("--export"))writeFileSync(resolve(root,"godot/data/catalog.json"),output)
else if(read("godot/data/catalog.json")!==output)fail("Native catalog drift. Run node scripts/native-content.mjs --export and review changes.")
const campaign=JSON.parse(read("godot/data/campaign.json")),floors=JSON.parse(read("godot/data/floors.json")),story=JSON.parse(read("godot/data/story.json")),lore=JSON.parse(read("godot/data/lore.json"))
for(const floor of floors){if(!campaign.enemies[floor.guardian]||floor.foes.some(id=>!campaign.enemies[id]))fail("Floor enemy "+floor.id)}
if(story.chapters.length!==floors.length||story.chapters.some((c,i)=>c.floor!==i+1))fail("Narrative chapter order")
if(new Set(lore.map(l=>l.id)).size!==lore.length||lore.some(l=>l.floor<1||l.floor>floors.length))fail("Lore")
console.log(JSON.stringify({skills:skills.length,bases:bases.length,affixes:affixes.length,uniques:uniques.length,floors:floors.length,lore:lore.length,chapters:story.chapters.length}))

const expansion=JSON.parse(read("godot/data/expansion.json")),craft=JSON.parse(read("godot/data/crafting.json"))
const enemies={...campaign.enemies,...expansion.enemies}
for(const floor of expansion.floors){if(!enemies[floor.guardian]||floor.foes.some(id=>!enemies[id]))fail("Expansion enemy "+floor.id)}
if(expansion.chapters.length!==expansion.floors.length||expansion.chapters.some((c,i)=>c.floor!==i+5))fail("Expansion chapter order")
if(new Set([...lore,...expansion.lore].map(l=>l.id)).size!==lore.length+expansion.lore.length)fail("Duplicate expansion lore")
const nativeExtra=JSON.parse(read("godot/data/native_classes.json"))
for(const s of craft.specializations){if(![...skills,...nativeExtra.skills].some(k=>k.classId===s.classId&&k.tree===s.tree)||s.price<0||s.unlock<1)fail("Specialization "+s.id)}
